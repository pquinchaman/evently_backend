import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { CommandHandler, EventBus } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial, EntityManager } from 'typeorm';
import { UpdateEntityHandler } from '../../../shared/cqrs/commands/handlers/update-entity.handler';
import { IUpdateActivityLoggable } from '../../../shared/cqrs/activity-logging/update-activity-loggable.interface';
import { EventActivityUpdatedEvent } from '../../../domain/activity/event-activity-updated.event';
import { UpdateEventActivityConfig } from '../../../domain/activity/update-event-activity-config';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { EventActivityAction } from '../../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../../domain/enums/event-activity-subject-type.enum';
import { PublishEventCommand, PublishEventCommandPayload } from './publish-event.command';
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';
import { resolveRepository } from '../../../shared/utils/repository.utils';
const STATUS_TRACKABLE: ReadonlyArray<keyof EventEntity> = ['status'];

@Injectable()
@CommandHandler(PublishEventCommand)
export class PublishEventHandler
    extends UpdateEntityHandler<EventEntity, PublishEventCommandPayload, PublishEventCommand>
    implements IUpdateActivityLoggable<EventEntity, PublishEventCommandPayload>
{
    constructor(
        @InjectRepository(EventEntity)
        protected readonly repository: Repository<EventEntity>,
        private readonly eventBus: EventBus,
        private readonly eventAccessService: EventAccessService,
    ) {
        super(repository);
    }

    protected async findEntity(
        payload: PublishEventCommandPayload,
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
        payload: PublishEventCommandPayload,
        _entityManager?: EntityManager,
    ): Promise<void> {
        await this.eventAccessService.authorize({ userId: payload.actorUserId, event: existingEntity, action: EventAction.PUBLISH, activeWorkspaceId: payload.workspaceId });

        if (existingEntity.status !== EventStatus.DRAFT) {
            throw new BadRequestException(
                `Cannot publish event in ${existingEntity.status} status. Only draft events can be published.`,
            );
        }
    }

    protected async buildEntityData(
        _existingEntity: EventEntity,
        _payload: PublishEventCommandPayload,
    ): Promise<DeepPartial<EventEntity>> {
        return { status: EventStatus.PUBLISHED };
    }

    resolveActivityConfig(
        _before: EventEntity,
        after: EventEntity,
        payload: PublishEventCommandPayload,
    ): UpdateEventActivityConfig<EventEntity> {
        return {
            eventId: after.id,
            actorUserId: payload.actorUserId,
            actorLabel: payload.actorLabel,
            action: EventActivityAction.EVENT_PUBLISHED,
            subjectType: EventActivitySubjectType.EVENT,
            subjectId: after.id,
            subjectLabel: after.title,
            trackableFields: STATUS_TRACKABLE,
        };
    }

    protected override async afterUpdate(
        before: EventEntity,
        saved: EventEntity,
        payload: PublishEventCommandPayload,
        _context: Record<string, never>,
        entityManager?: EntityManager,
    ): Promise<void> {
        this.eventBus.publish(
            new EventActivityUpdatedEvent(before, saved, this.resolveActivityConfig(before, saved, payload), entityManager),
        );
    }
}
