import { Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventCollaboratorInvitationEntity } from '../../../domain/entities/event-collaborator-invitation.entity';
import { EventCollaboratorInvitationStatus } from '../../../domain/enums/event-collaborator-invitation-status.enum';
import { RejectEventCollaborationCommand } from './reject-event-collaboration.command';

@Injectable()
@CommandHandler(RejectEventCollaborationCommand)
export class RejectEventCollaborationHandler implements ICommandHandler<RejectEventCollaborationCommand, void> {
    constructor(
        @InjectRepository(EventCollaboratorInvitationEntity)
        private readonly invitationRepository: Repository<EventCollaboratorInvitationEntity>,
    ) {}

    async execute(command: RejectEventCollaborationCommand): Promise<void> {
        const { token } = command.payload;

        const invitation = await this.invitationRepository.findOne({
            where: { acceptToken: token },
            select: { id: true, status: true, tokenExpiresAt: true },
        });

        if (!invitation) {
            throw new NotFoundException('Invitación no encontrada o token inválido');
        }

        if (invitation.status !== EventCollaboratorInvitationStatus.PENDING) {
            throw new UnprocessableEntityException({
                code: 'INVITATION_NOT_PENDING',
                message: 'Esta invitación ya fue procesada o expiró.',
            });
        }

        if (invitation.tokenExpiresAt && invitation.tokenExpiresAt < new Date()) {
            throw new UnprocessableEntityException({
                code: 'INVITATION_EXPIRED',
                message: 'El token de invitación ha expirado.',
            });
        }

        await this.invitationRepository.update(invitation.id, {
            status: EventCollaboratorInvitationStatus.REJECTED,
            acceptToken: null,
            tokenExpiresAt: null,
        });
    }
}
