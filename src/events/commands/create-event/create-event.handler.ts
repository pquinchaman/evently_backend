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
            workspaceId: payload.workspaceId,
            createdById: payload.actorUserId,
            title: payload.title,
            slug: context.slug,
            type: payload.type,
            startsAt: payload.startsAt,
            endsAt: payload.endsAt,
            timeZone: payload.timeZone,
            venueName: payload.venueName,
            venueAddress: payload.venueAddress,
            description: payload.description,
            canRsvp: payload.canRsvp ?? true,
        };
    }

    resolveActivityConfig(
        created: EventEntity,
        payload: CreateEventCommandPayload,
    ): CreateEventActivityConfig {
        return {
            eventId: created.id,
            actorUserId: payload.actorUserId,
            actorLabel: payload.actorLabel,
            action: EventActivityAction.EVENT_CREATED,
            subjectType: EventActivitySubjectType.EVENT,
            subjectId: created.id,
            subjectLabel: created.title,
            snapshot: {
                type: created.type,
                startsAt: created.startsAt.toISOString(),
                venueName: created.venueName,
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
