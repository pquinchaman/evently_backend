import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler, EventBus } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, EntityManager, Repository } from 'typeorm';
import { CreateEntityHandler } from '../../../shared/cqrs';
import { resolveRepository } from '../../../shared/utils/repository.utils';
import { InvitationTokenService } from '../../../shared/invitations';
import { WorkspaceAccessService } from '../../../shared/security/services/workspace-access.service';
import { WorkspaceAction } from '../../../shared/security/enums/workspace-action.enum';
import { WorkspaceMemberInvitedNotificationEvent } from '../../../domain/notifications/workspace-member-invited.notification-event';
import { WorkspaceMemberInvitationEntity } from '../../../domain/entities/workspace-member-invitation.entity';
import { WorkspaceMemberInvitationStatus } from '../../../domain/enums/workspace-member-invitation-status.enum';
import { WorkspaceMemberEntity } from '../../../domain/entities/workspace-member.entity';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { UserEntity } from '../../../domain/entities/user.entity';
import {
    InviteWorkspaceMemberCommand,
    InviteWorkspaceMemberCommandPayload,
} from './invite-workspace-member.command';

interface InviteMemberContext {
    workspaceName: string;
}

@Injectable()
@CommandHandler(InviteWorkspaceMemberCommand)
export class InviteWorkspaceMemberHandler extends CreateEntityHandler<
    WorkspaceMemberInvitationEntity,
    InviteWorkspaceMemberCommandPayload,
    InviteWorkspaceMemberCommand,
    InviteMemberContext
> {
    constructor(
        @InjectRepository(WorkspaceMemberInvitationEntity)
        repository: Repository<WorkspaceMemberInvitationEntity>,
        @InjectRepository(WorkspaceEntity)
        private readonly workspaceRepository: Repository<WorkspaceEntity>,
        @InjectRepository(WorkspaceMemberEntity)
        private readonly memberRepository: Repository<WorkspaceMemberEntity>,
        @InjectRepository(WorkspaceMemberInvitationEntity)
        private readonly invitationRepository: Repository<WorkspaceMemberInvitationEntity>,
        @InjectRepository(UserEntity)
        private readonly userRepository: Repository<UserEntity>,
        private readonly workspaceAccess: WorkspaceAccessService,
        private readonly invitationToken: InvitationTokenService,
        private readonly eventBus: EventBus,
    ) {
        super(repository);
    }

    protected override async beforeCreate(
        payload: InviteWorkspaceMemberCommandPayload,
        entityManager?: EntityManager,
    ): Promise<void> {
        const workspaceRepo = resolveRepository(this.workspaceRepository, entityManager);

        const workspace = await workspaceRepo.findOne({
            where: { id: payload.workspaceId },
            select: { id: true, ownerId: true },
        });

        if (!workspace) {
            throw new NotFoundException('Workspace no encontrado');
        }

        await this.workspaceAccess.authorize({ userId: payload.actorId, workspace, action: WorkspaceAction.MANAGE_MEMBERS });

        const normalizedEmail = payload.invitedEmail.toLowerCase().trim();

        const existingUser = await this.userRepository.findOne({
            where: { email: normalizedEmail },
            select: { id: true },
        });

        if (existingUser) {
            const memberRepo = resolveRepository(this.memberRepository, entityManager);

            const activeMember = await memberRepo.findOne({
                where: { workspaceId: payload.workspaceId, userId: existingUser.id },
                select: { id: true },
            });

            if (activeMember) {
                throw new ConflictException(
                    `El usuario "${normalizedEmail}" ya es miembro activo de este workspace`,
                );
            }
        }

        const invitationRepo = resolveRepository(this.invitationRepository, entityManager);

        const pendingInvitation = await invitationRepo.findOne({
            where: {
                workspaceId: payload.workspaceId,
                recipientEmail: normalizedEmail,
                status: WorkspaceMemberInvitationStatus.PENDING,
            },
            select: { id: true },
        });

        if (pendingInvitation) {
            throw new ConflictException(
                `Ya existe una invitación pendiente para "${normalizedEmail}" en este workspace`,
            );
        }
    }

    protected override async resolveCreationContext(
        payload: InviteWorkspaceMemberCommandPayload,
        entityManager?: EntityManager,
    ): Promise<InviteMemberContext> {
        const repo = resolveRepository(this.workspaceRepository, entityManager);

        const workspace = await repo.findOne({
            where: { id: payload.workspaceId },
            select: { name: true },
        });

        return { workspaceName: workspace!.name };
    }

    protected async buildEntityData(
        payload: InviteWorkspaceMemberCommandPayload,
    ): Promise<DeepPartial<WorkspaceMemberInvitationEntity>> {
        const { token, expiresAt } = this.invitationToken.generate();

        return {
            workspaceId: payload.workspaceId,
            invitedById: payload.actorId,
            recipientEmail: payload.invitedEmail.toLowerCase().trim(),
            role: payload.role,
            status: WorkspaceMemberInvitationStatus.PENDING,
            acceptToken: token,
            tokenExpiresAt: expiresAt,
        };
    }

    protected override async afterCreate(
        saved: WorkspaceMemberInvitationEntity,
        payload: InviteWorkspaceMemberCommandPayload,
        context: InviteMemberContext,
    ): Promise<void> {
        this.eventBus.publish(
            new WorkspaceMemberInvitedNotificationEvent(
                saved.recipientEmail,
                context.workspaceName,
                payload.actorLabel,
                saved.acceptToken!,
            ),
        );
    }
}
