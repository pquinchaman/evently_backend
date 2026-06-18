import { Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import { CommandHandler, EventBus } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial, EntityManager } from 'typeorm';
import { UpdateEntityHandler } from '../../../shared/cqrs/commands/handlers/update-entity.handler';
import { IUpdateActivityLoggable } from '../../../shared/cqrs/activity-logging/update-activity-loggable.interface';
import { EventActivityUpdatedEvent } from '../../../domain/activity/event-activity-updated.event';
import { UpdateEventActivityConfig } from '../../../domain/activity/update-event-activity-config';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventActivityAction } from '../../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../../domain/enums/event-activity-subject-type.enum';
import { UpdateEventCommand, UpdateEventCommandPayload } from './update-event.command';
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { EventSlugService } from '../../services/event-slug.service';
import { EVENT_TRACKABLE_FIELDS } from '../../constants/event-trackable-fields';
import { resolveRepository } from '../../../shared/utils/repository.utils';
interface UpdateEventUpdateContext {
    slug?: string;
}

@Injectable()
@CommandHandler(UpdateEventCommand)
export class UpdateEventHandler
    extends UpdateEntityHandler<
        EventEntity,
        UpdateEventCommandPayload,
        UpdateEventCommand,
        UpdateEventUpdateContext
    >
    implements IUpdateActivityLoggable<EventEntity, UpdateEventCommandPayload>
{
    constructor(
        @InjectRepository(EventEntity)
        protected readonly repository: Repository<EventEntity>,
        protected readonly eventSlugService: EventSlugService,
        private readonly eventBus: EventBus,
        private readonly eventAccessService: EventAccessService,
    ) {
        super(repository);
    }

    protected async findEntity(
        payload: UpdateEventCommandPayload,
        entityManager?: EntityManager,
    ): Promise<EventEntity> {
        const repository = resolveRepository(this.repository, entityManager);
        const event = await repository.findOne({ where: { id: payload.id } });

        if (!event) {
            throw new NotFoundException(`Event with id ${payload.id} not found`);
        }

        return event;
    }

    protected async beforeUpdate(
        existingEntity: EventEntity,
        payload: UpdateEventCommandPayload,
        _entityManager?: EntityManager,
    ): Promise<void> {
        await this.eventAccessService.authorize({ userId: payload.updatedById, event: existingEntity, action: EventAction.EDIT, activeWorkspaceId: payload.workspaceId });

        if (existingEntity.status === EventStatus.CANCELLED || existingEntity.status === EventStatus.ARCHIVED) {
            throw new UnprocessableEntityException(
                `No se puede modificar un evento en estado '${existingEntity.status}'`,
            );
        }

        if (existingEntity.status === EventStatus.PUBLISHED && payload.type !== undefined) {
            throw new UnprocessableEntityException(
                'No se puede cambiar el tipo de un evento publicado',
            );
        }
    }

    protected async resolveUpdateContext(
        existingEntity: EventEntity,
        payload: UpdateEventCommandPayload,
        entityManager?: EntityManager,
    ): Promise<UpdateEventUpdateContext> {
        const context: UpdateEventUpdateContext = {};

        const hasTitleChanged = this.hasChanged(payload.title, existingEntity.title);

        if (hasTitleChanged) {
            const repository = resolveRepository(this.repository, entityManager);
            const baseSlug = this.eventSlugService.generateBaseSlug(payload.title);

            const existingEvents = await repository
                .createQueryBuilder('event')
                .select(['event.slug'])
                .where('event.slug = :baseSlug', { baseSlug })
                .orWhere('event.slug LIKE :pattern', { pattern: `${baseSlug}-%` })
                .andWhere('event.id != :currentEventId', { currentEventId: existingEntity.id })
                .getMany();

            context.slug = this.eventSlugService.resolveNextSlug(
                baseSlug,
                existingEvents.map((event) => event.slug),
            );
        }

        return context;
    }

    protected async buildEntityData(
        _existingEntity: EventEntity,
        payload: UpdateEventCommandPayload,
        context: UpdateEventUpdateContext,
    ): Promise<DeepPartial<EventEntity>> {
        const updateData: DeepPartial<EventEntity> = {};

        if (payload.title !== undefined) updateData.title = payload.title;
        if (context.slug !== undefined) updateData.slug = context.slug;
        if (payload.type !== undefined) updateData.type = payload.type;
        if (payload.startsAt !== undefined) updateData.startsAt = payload.startsAt;
        if (payload.endsAt !== undefined) updateData.endsAt = payload.endsAt;
        if (payload.timeZone !== undefined) updateData.timeZone = payload.timeZone;
        if (payload.venueName !== undefined) updateData.venueName = payload.venueName;
        if (payload.venueAddress !== undefined) updateData.venueAddress = payload.venueAddress;
        if (payload.description !== undefined) updateData.description = payload.description;
        if (payload.canRsvp !== undefined) updateData.canRsvp = payload.canRsvp;

        updateData.updatedById = payload.updatedById;

        return updateData;
    }

    resolveActivityConfig(
        _before: EventEntity,
        after: EventEntity,
        payload: UpdateEventCommandPayload,
    ): UpdateEventActivityConfig<EventEntity> {
        return {
            eventId: after.id,
            actorUserId: payload.updatedById,
            actorLabel: payload.actorLabel,
            action: EventActivityAction.EVENT_UPDATED,
            subjectType: EventActivitySubjectType.EVENT,
            subjectId: after.id,
            subjectLabel: after.title,
            trackableFields: EVENT_TRACKABLE_FIELDS,
        };
    }

    protected override async afterUpdate(
        before: EventEntity,
        saved: EventEntity,
        payload: UpdateEventCommandPayload,
        _context: UpdateEventUpdateContext,
        entityManager?: EntityManager,
    ): Promise<void> {
        const activityConfig = this.resolveActivityConfig(before, saved, payload);
        this.eventBus.publish(
            new EventActivityUpdatedEvent(before, saved, activityConfig, entityManager),
        );
    }
}
