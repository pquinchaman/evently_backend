import { Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { InvitationTokenService } from '../../../shared/invitations';
import { WorkspaceMemberInvitationEntity } from '../../../domain/entities/workspace-member-invitation.entity';
import { WorkspaceMemberEntity } from '../../../domain/entities/workspace-member.entity';
import { WorkspaceMemberInvitationStatus } from '../../../domain/enums/workspace-member-invitation-status.enum';
import { UserEntity } from '../../../domain/entities/user.entity';
import { AcceptWorkspaceInvitationCommand } from './accept-workspace-invitation.command';

export interface AcceptWorkspaceInvitationResult {
    memberId: string;
    workspaceId: string;
    userId: string;
}

@Injectable()
@CommandHandler(AcceptWorkspaceInvitationCommand)
export class AcceptWorkspaceInvitationHandler
    implements ICommandHandler<AcceptWorkspaceInvitationCommand, AcceptWorkspaceInvitationResult>
{
    constructor(
        @InjectRepository(WorkspaceMemberInvitationEntity)
        private readonly invitationRepository: Repository<WorkspaceMemberInvitationEntity>,
        @InjectRepository(UserEntity)
        private readonly userRepository: Repository<UserEntity>,
        private readonly dataSource: DataSource,
        private readonly invitationToken: InvitationTokenService,
    ) {}

    async execute(command: AcceptWorkspaceInvitationCommand): Promise<AcceptWorkspaceInvitationResult> {
        const { token } = command.payload;

        const invitation = await this.invitationRepository.findOne({
            where: { acceptToken: token },
            select: {
                id: true,
                workspaceId: true,
                recipientEmail: true,
                role: true,
                status: true,
                tokenExpiresAt: true,
            },
        });

        if (!invitation) {
            throw new NotFoundException('Invitación no encontrada o token inválido');
        }

        this.invitationToken.assertValid(invitation);

        const user = await this.userRepository.findOne({
            where: { email: invitation.recipientEmail },
            select: { id: true },
        });

        if (!user) {
            throw new NotFoundException(
                'No existe una cuenta registrada con el email de esta invitación. Registrate primero.',
            );
        }

        let member!: WorkspaceMemberEntity;

        await this.dataSource.transaction(async (em) => {
            await em.update(WorkspaceMemberInvitationEntity, invitation.id, {
                status: WorkspaceMemberInvitationStatus.ACCEPTED,
                acceptToken: null,
                tokenExpiresAt: null,
            });

            member = em.create(WorkspaceMemberEntity, {
                workspaceId: invitation.workspaceId,
                userId: user.id,
                role: invitation.role,
                invitationId: invitation.id,
            });
            await em.save(WorkspaceMemberEntity, member);
        });

        return {
            memberId: member.id,
            workspaceId: invitation.workspaceId,
            userId: user.id,
        };
    }
}
