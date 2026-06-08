import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventCollaboratorInvitationEntity } from '../../../domain/entities/event-collaborator-invitation.entity';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventCollaboratorInvitationStatus } from '../../../domain/enums/event-collaborator-invitation-status.enum';
import { InvitationTokenService } from '../../../shared/invitations';
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';
import { CollaboratorInvitedNotificationEvent } from '../../../domain/notifications/collaborator-invited.notification-event';
import { ResendEventCollaboratorInvitationCommand } from './resend-event-collaborator-invitation.command';

@Injectable()
@CommandHandler(ResendEventCollaboratorInvitationCommand)
export class ResendEventCollaboratorInvitationHandler
    implements ICommandHandler<ResendEventCollaboratorInvitationCommand>
{
    constructor(
        @InjectRepository(EventCollaboratorInvitationEntity)
        private readonly invitationRepository: Repository<EventCollaboratorInvitationEntity>,
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
        private readonly eventAccess: EventAccessService,
        private readonly invitationToken: InvitationTokenService,
        private readonly eventBus: EventBus,
    ) {}

    async execute(command: ResendEventCollaboratorInvitationCommand): Promise<void> {
        const { eventId, invitationId, actorUserId, actorLabel } = command.payload;

        // Verificar que el evento existe y el usuario tiene permisos
        const event = await this.eventRepository.findOne({
            where: { id: eventId },
            select: { id: true, workspaceId: true, title: true },
        });

        if (!event) {
            throw new NotFoundException(`Evento con id "${eventId}" no encontrado`);
        }

        await this.eventAccess.authorize({
            userId: actorUserId,
            event: { id: event.id, workspaceId: event.workspaceId },
            action: EventAction.INVITE_COLLABORATOR,
        });

        // Buscar la invitación
        const invitation = await this.invitationRepository.findOne({
            where: { id: invitationId, eventId },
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
            throw new NotFoundException('Invitación no encontrada');
        }

        // Validar que la invitación está en estado pendiente o expirada
        if (invitation.status === EventCollaboratorInvitationStatus.ACCEPTED) {
            throw new ForbiddenException('La invitación ya fue aceptada');
        }

        if (invitation.status === EventCollaboratorInvitationStatus.REJECTED) {
            throw new ForbiddenException('La invitación fue rechazada');
        }

        // Generar nuevo token y fecha de expiración
        const { token, expiresAt } = this.invitationToken.generate();

        // Actualizar la invitación con nuevo token
        await this.invitationRepository.update(invitation.id, {
            status: EventCollaboratorInvitationStatus.PENDING,
            acceptToken: token,
            tokenExpiresAt: expiresAt,
        });

        // Publicar evento para enviar notificación
        this.eventBus.publish(
            new CollaboratorInvitedNotificationEvent(
                invitation.recipientEmail,
                event.title,
                actorLabel,
                token,
            ),
        );
    }
}
