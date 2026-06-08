import { Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InvitationTokenService } from '../../../shared/invitations';
import { WorkspaceMemberInvitationEntity } from '../../../domain/entities/workspace-member-invitation.entity';
import { WorkspaceMemberInvitationStatus } from '../../../domain/enums/workspace-member-invitation-status.enum';
import { RejectWorkspaceInvitationCommand } from './reject-workspace-invitation.command';

@Injectable()
@CommandHandler(RejectWorkspaceInvitationCommand)
export class RejectWorkspaceInvitationHandler
    implements ICommandHandler<RejectWorkspaceInvitationCommand, void>
{
    constructor(
        @InjectRepository(WorkspaceMemberInvitationEntity)
        private readonly invitationRepository: Repository<WorkspaceMemberInvitationEntity>,
        private readonly invitationToken: InvitationTokenService,
    ) {}

    async execute(command: RejectWorkspaceInvitationCommand): Promise<void> {
        const { token } = command.payload;

        const invitation = await this.invitationRepository.findOne({
            where: { acceptToken: token },
            select: { id: true, status: true, tokenExpiresAt: true },
        });

        if (!invitation) {
            throw new NotFoundException('Invitación no encontrada o token inválido');
        }

        this.invitationToken.assertValid(invitation);

        await this.invitationRepository.update(invitation.id, {
            status: WorkspaceMemberInvitationStatus.REJECTED,
            acceptToken: null,
            tokenExpiresAt: null,
        });
    }
}
