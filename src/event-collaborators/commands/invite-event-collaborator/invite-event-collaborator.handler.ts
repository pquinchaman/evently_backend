import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler, EventBus } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, EntityManager, Repository } from 'typeorm';
import { CreateEntityHandler } from '../../../shared/cqrs';
import { InvitationTokenService } from '../../../shared/invitations';
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';
import { CollaboratorInvitedNotificationEvent } from '../../../domain/notifications/collaborator-invited.notification-event';
import { EventCollaboratorInvitationEntity } from '../../../domain/entities/event-collaborator-invitation.entity';
import { EventCollaboratorInvitationStatus } from '../../../domain/enums/event-collaborator-invitation-status.enum';
import { EventEntity } from '../../../domain/entities/event.entity';
import {
    InviteEventCollaboratorCommand,
    InviteEventCollaboratorCommandPayload,
} from './invite-event-collaborator.command';

interface InviteCollaboratorContext {
    eventTitle: string;
}

@Injectable()
@CommandHandler(InviteEventCollaboratorCommand)
export class InviteEventCollaboratorHandler extends CreateEntityHandler<
    EventCollaboratorInvitationEntity,
    InviteEventCollaboratorCommandPayload,
    InviteEventCollaboratorCommand,
    InviteCollaboratorContext
> {
    constructor(
        @InjectRepository(EventCollaboratorInvitationEntity)
        repository: Repository<EventCollaboratorInvitationEntity>,
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
        @InjectRepository(EventCollaboratorInvitationEntity)
        private readonly invitationRepository: Repository<EventCollaboratorInvitationEntity>,
        private readonly eventAccess: EventAccessService,
        private readonly eventBus: EventBus,
        private readonly invitationToken: InvitationTokenService,
    ) {
        super(repository);
    }

    protected override async beforeCreate(
        payload: InviteEventCollaboratorCommandPayload,
        entityManager?: EntityManager,
    ): Promise<void> {
        const eventRepo = entityManager
            ? entityManager.getRepository(EventEntity)
            : this.eventRepository;

        const event = await eventRepo.findOne({
            where: { id: payload.eventId },
            select: { id: true, workspaceId: true },
        });

        if (!event) {
            throw new NotFoundException(`Evento con id "${payload.eventId}" no encontrado`);
        }

        await this.eventAccess.assertCan(
            payload.actorUserId,
            { id: event.id, workspaceId: event.workspaceId },
            EventAction.INVITE_COLLABORATOR,
        );

        const invitationRepo = entityManager
            ? entityManager.getRepository(EventCollaboratorInvitationEntity)
            : this.invitationRepository;

        const existing = await invitationRepo.findOne({
            where: {
                eventId: payload.eventId,
                recipientEmail: payload.recipientEmail.toLowerCase().trim(),
                status: EventCollaboratorInvitationStatus.PENDING,
            },
            select: { id: true },
        });

        if (existing) {
            throw new ConflictException(
                `Ya existe una invitación pendiente para "${payload.recipientEmail}" en este evento`,
            );
        }
    }

    protected override async resolveCreationContext(
        payload: InviteEventCollaboratorCommandPayload,
        entityManager?: EntityManager,
    ): Promise<InviteCollaboratorContext> {
        const repo = entityManager
            ? entityManager.getRepository(EventEntity)
            : this.eventRepository;

        const event = await repo.findOne({
            where: { id: payload.eventId },
            select: { title: true },
        });

        return { eventTitle: event!.title };
    }

    protected async buildEntityData(
        payload: InviteEventCollaboratorCommandPayload,
    ): Promise<DeepPartial<EventCollaboratorInvitationEntity>> {
        const { token, expiresAt } = this.invitationToken.generate();

        return {
            eventId: payload.eventId,
            invitedById: payload.actorUserId,
            recipientEmail: payload.recipientEmail.toLowerCase().trim(),
            role: payload.role,
            status: EventCollaboratorInvitationStatus.PENDING,
            acceptToken: token,
            tokenExpiresAt: expiresAt,
        };
    }

    protected override async afterCreate(
        saved: EventCollaboratorInvitationEntity,
        payload: InviteEventCollaboratorCommandPayload,
        context: InviteCollaboratorContext,
    ): Promise<void> {
        this.eventBus.publish(
            new CollaboratorInvitedNotificationEvent(
                saved.recipientEmail,
                context.eventTitle,
                payload.actorLabel,
                saved.acceptToken!,
            ),
        );
    }
}
