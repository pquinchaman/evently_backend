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
import { CancelEventCommand, CancelEventCommandPayload } from './cancel-event.command';

const STATUS_TRACKABLE: ReadonlyArray<keyof EventEntity> = ['status'];

@Injectable()
@CommandHandler(CancelEventCommand)
export class CancelEventHandler extends UpdateEntityHandler<
    EventEntity,
    CancelEventCommandPayload,
    CancelEventCommand
> {
    constructor(
        @InjectRepository(EventEntity)
        protected readonly repository: Repository<EventEntity>,
        eventBus: EventBus,
    ) {
        super(repository, eventBus);
    }

    protected async findEntity(
        payload: CancelEventCommandPayload,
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
        payload: CancelEventCommandPayload,
    ): Promise<void> {
        if (existingEntity.ownerId !== payload.ownerId) {
            throw new ForbiddenException('You can only cancel your own events');
        }

        if (existingEntity.status !== EventStatus.PUBLISHED) {
            throw new BadRequestException(
                `Cannot cancel event in ${existingEntity.status} status. Only published events can be cancelled.`,
            );
        }
    }

    protected async mapToEntityData(
        _existingEntity: EventEntity,
        _payload: CancelEventCommandPayload,
    ): Promise<DeepPartial<EventEntity>> {
        return { status: EventStatus.CANCELLED };
    }

    protected declareActivity(
        _before: EventEntity,
        after: EventEntity,
        payload: CancelEventCommandPayload,
    ): UpdateEventActivityDeclaration<EventEntity> {
        return {
            eventId: after.id,
            actorUserId: payload.ownerId,
            actorLabel: payload.actorLabel,
            action: EventActivityAction.EVENT_CANCELLED,
            subjectType: EventActivitySubjectType.EVENT,
            subjectId: after.id,
            subjectLabel: after.title,
            trackableFields: STATUS_TRACKABLE,
        };
    }
}
