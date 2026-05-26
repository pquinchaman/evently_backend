import { Injectable } from '@nestjs/common';
import { CommandHandler, EventBus } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial, EntityManager } from 'typeorm';
import { CreateEntityHandler } from '../../../shared/cqrs/commands/handlers/create-entity.handler';
import { ICreateActivityLoggable } from '../../../shared/cqrs/activity-logging/create-activity-loggable.interface';
import { EventActivityCreatedEvent } from '../../../domain/activity/event-activity-created.event';
import { CreateEventActivityConfig } from '../../../domain/activity/create-event-activity-config';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventActivityAction } from '../../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../../domain/enums/event-activity-subject-type.enum';
import { CreateEventCommand, CreateEventCommandPayload } from './create-event.command';
import { EventSlugService } from '../../services/event-slug.service';
import { resolveRepository } from '../../../shared/utils/repository.utils';
interface CreateEventCreationContext {
    slug: string;
}

@Injectable()
@CommandHandler(CreateEventCommand)
export class CreateEventHandler
    extends CreateEntityHandler<
        EventEntity,
        CreateEventCommandPayload,
        CreateEventCommand,
        CreateEventCreationContext
    >
    implements ICreateActivityLoggable<EventEntity, CreateEventCommandPayload>
{
    constructor(
        @InjectRepository(EventEntity)
        protected readonly repository: Repository<EventEntity>,
        protected readonly eventSlugService: EventSlugService,
        private readonly eventBus: EventBus,
    ) {
        super(repository);
    }

    protected async resolveCreationContext(
        payload: CreateEventCommandPayload,
        entityManager?: EntityManager,
    ): Promise<CreateEventCreationContext> {
        const repository = resolveRepository(this.repository, entityManager);
        const baseSlug = this.eventSlugService.generateBaseSlug(payload.title);

        const existingEvents = await repository
            .createQueryBuilder('event')
            .select(['event.slug'])
            .where('event.slug = :baseSlug', { baseSlug })
            .orWhere('event.slug LIKE :pattern', { pattern: `${baseSlug}-%` })
            .getMany();

        const slug = this.eventSlugService.resolveNextSlug(
            baseSlug,
            existingEvents.map((event) => event.slug),
        );

        return { slug };
    }

    protected async buildEntityData(
        payload: CreateEventCommandPayload,
        context: CreateEventCreationContext,
    ): Promise<DeepPartial<EventEntity>> {
        return {
            ownerId: payload.ownerId,
            createdById: payload.ownerId,
            title: payload.title,
            slug: context.slug,
            eventType: payload.eventType,
            startsAt: payload.startsAt,
            endsAt: payload.endsAt,
            timeZone: payload.timeZone,
            locationName: payload.locationName,
            locationAddress: payload.locationAddress,
            description: payload.description,
            rsvpEnabled: payload.rsvpEnabled ?? true,
        };
    }

    resolveActivityConfig(
        created: EventEntity,
        payload: CreateEventCommandPayload,
    ): CreateEventActivityConfig {
        return {
            eventId: created.id,
            actorUserId: payload.ownerId,
            actorLabel: payload.actorLabel,
            action: EventActivityAction.EVENT_CREATED,
            subjectType: EventActivitySubjectType.EVENT,
            subjectId: created.id,
            subjectLabel: created.title,
            snapshot: {
                eventType: created.eventType,
                startsAt: created.startsAt.toISOString(),
                locationName: created.locationName,
            },
        };
    }

    protected override async afterCreate(
        saved: EventEntity,
        payload: CreateEventCommandPayload,
        _context: CreateEventCreationContext,
        entityManager?: EntityManager,
    ): Promise<void> {
        this.eventBus.publish(
            new EventActivityCreatedEvent(saved, this.resolveActivityConfig(saved, payload), entityManager),
        );
    }
}
