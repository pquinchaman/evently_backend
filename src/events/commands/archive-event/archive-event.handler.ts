import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { CommandHandler, EventBus } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial, EntityManager } from 'typeorm';
import { UpdateEntityHandler } from '../../../shared/cqrs/commands/handlers/update-entity.handler';
import { UpdateEventActivityDeclaration } from '../../../shared/cqrs/activity/update-event-activity-declaration';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { EventActivityAction } from '../../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../../domain/enums/event-activity-subject-type.enum';
import { ArchiveEventCommand, ArchiveEventCommandPayload } from './archive-event.command';

const STATUS_TRACKABLE: ReadonlyArray<keyof EventEntity> = ['status'];

@Injectable()
@CommandHandler(ArchiveEventCommand)
export class ArchiveEventHandler extends UpdateEntityHandler<
    EventEntity,
    ArchiveEventCommandPayload,
    ArchiveEventCommand
> {
    constructor(
        @InjectRepository(EventEntity)
        protected readonly repository: Repository<EventEntity>,
        eventBus: EventBus,
    ) {
        super(repository, eventBus);
    }

    protected async findEntity(
        payload: ArchiveEventCommandPayload,
        entityManager?: EntityManager,
    ): Promise<EventEntity> {
        const repository = this.getRepository(entityManager);
        const event = await repository.findOne({ where: { id: payload.id } });

        if (!event) {
            throw new NotFoundException(`Event with id ${payload.id} not found`);
        }

        return event;
    }

    protected async ensureCanUpdate(
        existingEntity: EventEntity,
        payload: ArchiveEventCommandPayload,
    ): Promise<void> {
        if (existingEntity.ownerId !== payload.ownerId) {
            throw new ForbiddenException('You can only archive your own events');
        }

        const allowedStatuses = [EventStatus.DRAFT, EventStatus.PUBLISHED, EventStatus.CANCELLED];
        if (!allowedStatuses.includes(existingEntity.status)) {
            throw new BadRequestException(
                `Cannot archive event in ${existingEntity.status} status. Only draft, published, or cancelled events can be archived.`,
            );
        }
    }

    protected async mapToEntityData(
        _existingEntity: EventEntity,
        _payload: ArchiveEventCommandPayload,
    ): Promise<DeepPartial<EventEntity>> {
        return { status: EventStatus.ARCHIVED };
    }

    protected declareActivity(
        _before: EventEntity,
        after: EventEntity,
        payload: ArchiveEventCommandPayload,
    ): UpdateEventActivityDeclaration<EventEntity> {
        return {
            eventId: after.id,
            actorUserId: payload.ownerId,
            actorLabel: payload.actorLabel,
            action: EventActivityAction.EVENT_ARCHIVED,
            subjectType: EventActivitySubjectType.EVENT,
            subjectId: after.id,
            subjectLabel: after.title,
            trackableFields: STATUS_TRACKABLE,
        };
    }
}
