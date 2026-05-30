import { Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { EventCollaboratorInvitationEntity } from '../../../domain/entities/event-collaborator-invitation.entity';
import { EventCollaboratorEntity } from '../../../domain/entities/event-collaborator.entity';
import { UserEntity } from '../../../domain/entities/user.entity';
import { EventCollaboratorInvitationStatus } from '../../../domain/enums/event-collaborator-invitation-status.enum';
import { InviteeNotRegisteredException } from '../../exceptions/invitee-not-registered.exception';
import { AcceptEventCollaborationCommand } from './accept-event-collaboration.command';
import { AcceptEventCollaborationResult } from './accept-event-collaboration.result';

@Injectable()
@CommandHandler(AcceptEventCollaborationCommand)
export class AcceptEventCollaborationHandler
    implements ICommandHandler<AcceptEventCollaborationCommand, AcceptEventCollaborationResult>
{
    constructor(
        @InjectRepository(EventCollaboratorInvitationEntity)
        private readonly invitationRepository: Repository<EventCollaboratorInvitationEntity>,
        @InjectRepository(UserEntity)
        private readonly userRepository: Repository<UserEntity>,
        private readonly dataSource: DataSource,
    ) {}

    async execute(command: AcceptEventCollaborationCommand): Promise<AcceptEventCollaborationResult> {
        const { token } = command.payload;

        const invitation = await this.invitationRepository.findOne({
            where: { acceptToken: token },
            select: {
                id: true,
                eventId: true,
                recipientEmail: true,
                role: true,
                status: true,
                tokenExpiresAt: true,
            },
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

        const user = await this.userRepository.findOne({
            where: { email: invitation.recipientEmail },
            select: { id: true, fullName: true },
        });

        if (!user) {
            throw new InviteeNotRegisteredException(token);
        }

        let collaborator!: EventCollaboratorEntity;

        // Atomic: marking the invitation as consumed and creating the collaborator record
        // are a single invariant — one must not succeed without the other.
        await this.dataSource.transaction(async (em) => {
            await em.update(EventCollaboratorInvitationEntity, invitation.id, {
                status: EventCollaboratorInvitationStatus.ACCEPTED,
                acceptToken: null,
                tokenExpiresAt: null,
            });

            collaborator = em.create(EventCollaboratorEntity, {
                eventId: invitation.eventId,
                userId: user.id,
                role: invitation.role,
                invitationId: invitation.id,
            });
            await em.save(EventCollaboratorEntity, collaborator);
        });

        return {
            collaboratorId: collaborator.id,
            eventId: invitation.eventId,
            userId: user.id,
            role: invitation.role,
        };
    }
}
