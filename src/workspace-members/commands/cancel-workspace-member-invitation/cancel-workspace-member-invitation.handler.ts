import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkspaceMemberInvitationEntity } from '../../../domain/entities/workspace-member-invitation.entity';
import { WorkspaceMemberInvitationStatus } from '../../../domain/enums/workspace-member-invitation-status.enum';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { WorkspaceAccessService } from '../../../shared/security/services/workspace-access.service';
import { WorkspaceAction } from '../../../shared/security/enums/workspace-action.enum';
import { CancelWorkspaceMemberInvitationCommand } from './cancel-workspace-member-invitation.command';

@Injectable()
@CommandHandler(CancelWorkspaceMemberInvitationCommand)
export class CancelWorkspaceMemberInvitationHandler
    implements ICommandHandler<CancelWorkspaceMemberInvitationCommand, void>
{
    constructor(
        @InjectRepository(WorkspaceMemberInvitationEntity)
        private readonly invitationRepository: Repository<WorkspaceMemberInvitationEntity>,
        @InjectRepository(WorkspaceEntity)
        private readonly workspaceRepository: Repository<WorkspaceEntity>,
        private readonly workspaceAccess: WorkspaceAccessService,
    ) {}

    async execute(command: CancelWorkspaceMemberInvitationCommand): Promise<void> {
        const { workspaceId, invitationId, actorId } = command.payload;

        const workspace = await this.workspaceRepository.findOne({
            where: { id: workspaceId },
            select: { id: true, ownerId: true },
        });

        if (!workspace) {
            throw new NotFoundException('Workspace no encontrado');
        }

        await this.workspaceAccess.authorize({
            userId: actorId,
            workspace,
            action: WorkspaceAction.MANAGE_MEMBERS,
        });

        const invitation = await this.invitationRepository.findOne({
            where: { id: invitationId, workspaceId },
            select: { id: true, status: true },
        });

        if (!invitation) {
            throw new NotFoundException('Invitación no encontrada');
        }

        if (invitation.status !== WorkspaceMemberInvitationStatus.PENDING) {
            throw new ForbiddenException('Solo se pueden cancelar invitaciones pendientes');
        }

        await this.invitationRepository.update(invitation.id, {
            status: WorkspaceMemberInvitationStatus.REJECTED,
            acceptToken: null,
            tokenExpiresAt: null,
        });
    }
}
