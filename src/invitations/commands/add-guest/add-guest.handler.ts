import { Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler, EventBus } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, EntityManager, Repository } from 'typeorm';
import { CreateEntityHandler } from '../../../shared/cqrs/commands/handlers/create-entity.handler';
import { resolveRepository } from '../../../shared/utils/repository.utils';
import { ICreateActivityLoggable } from '../../../shared/cqrs/activity-logging/create-activity-loggable.interface';
import { EventActivityCreatedEvent } from '../../../domain/activity/event-activity-created.event';
import { CreateEventActivityConfig } from '../../../domain/activity/create-event-activity-config';
import { GuestEntity } from '../../../domain/entities/guest.entity';
import { InvitationGroupEntity } from '../../../domain/entities/invitation-group.entity';
import { GuestAgeGroup } from '../../../domain/enums/guest-age-group.enum';
import { EventActivityAction } from '../../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../../domain/enums/event-activity-subject-type.enum';
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';
import { AddGuestCommand, AddGuestCommandPayload } from './add-guest.command';

interface AddGuestCreationContext {
    eventId: string;
}

@Injectable()
@CommandHandler(AddGuestCommand)
export class AddGuestHandler
    extends CreateEntityHandler<
        GuestEntity,
        AddGuestCommandPayload,
        AddGuestCommand,
        AddGuestCreationContext
    >
    implements ICreateActivityLoggable<GuestEntity, AddGuestCommandPayload>
{
    constructor(
        @InjectRepository(GuestEntity)
        repository: Repository<GuestEntity>,
        @InjectRepository(InvitationGroupEntity)
        private readonly invitationGroupRepository: Repository<InvitationGroupEntity>,
        private readonly eventBus: EventBus,
        private readonly eventAccess: EventAccessService,
    ) {
        super(repository);
    }

    async beforeCreate(
        payload: AddGuestCommandPayload,
        entityManager?: EntityManager,
    ): Promise<void> {
        const repo = resolveRepository(this.invitationGroupRepository, entityManager);

        const group = await repo.findOne({
            where: { id: payload.groupId, archivedAt: null },
            relations: { event: true },
        });

        if (!group) {
            throw new NotFoundException(
                `Invitation group with id ${payload.groupId} not found`,
            );
        }

        await this.eventAccess.authorize({ userId: payload.actorUserId, event: group.event, action: EventAction.MANAGE_GUESTS, activeWorkspaceId: payload.workspaceId });
    }

    protected async resolveCreationContext(
        payload: AddGuestCommandPayload,
        entityManager?: EntityManager,
    ): Promise<AddGuestCreationContext> {
        const repo = resolveRepository(this.invitationGroupRepository, entityManager);

        const group = await repo.findOne({
            where: { id: payload.groupId },
            select: { id: true, eventId: true },
        });

        return { eventId: group!.eventId };
    }

    protected async buildEntityData(
        payload: AddGuestCommandPayload,
    ): Promise<DeepPartial<GuestEntity>> {
        return {
            invitationGroupId: payload.groupId,
            createdById: payload.actorUserId,
            fullName: payload.fullName,
            ageGroup: payload.ageGroup ?? GuestAgeGroup.ADULT,
            isGroupContact: false,
            email: payload.email ?? null,
            phone: payload.phone ?? null,
        };
    }

    // eventId es opcional para satisfacer la firma de la interfaz (2 params),
    // pero afterCreate siempre lo provee porque GuestEntity no expone eventId directamente.
    resolveActivityConfig(
        created: GuestEntity,
        payload: AddGuestCommandPayload,
        eventId?: string,
    ): CreateEventActivityConfig {
        return {
            eventId: eventId!,
            actorUserId: payload.actorUserId,
            actorLabel: payload.actorLabel,
            action: EventActivityAction.GUEST_ADDED,
            subjectType: EventActivitySubjectType.GUEST,
            subjectId: created.id,
            subjectLabel: created.fullName,
            snapshot: {
                ageGroup: created.ageGroup,
                invitationGroupId: created.invitationGroupId,
            },
        };
    }

    protected override async afterCreate(
        saved: GuestEntity,
        payload: AddGuestCommandPayload,
        context: AddGuestCreationContext,
        entityManager?: EntityManager,
    ): Promise<void> {
        this.eventBus.publish(
            new EventActivityCreatedEvent(
                saved,
                this.resolveActivityConfig(saved, payload, context.eventId),
                entityManager,
            ),
        );
    }
}
