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
import { PublishEventCommand, PublishEventCommandPayload } from './publish-event.command';

const STATUS_TRACKABLE: ReadonlyArray<keyof EventEntity> = ['status'];

@Injectable()
@CommandHandler(PublishEventCommand)
export class PublishEventHandler extends UpdateEntityHandler<
    EventEntity,
    PublishEventCommandPayload,
    PublishEventCommand
> {
    constructor(
        @InjectRepository(EventEntity)
        protected readonly repository: Repository<EventEntity>,
        eventBus: EventBus,
    ) {
        super(repository, eventBus);
    }

    protected async findEntity(
        payload: PublishEventCommandPayload,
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
        payload: PublishEventCommandPayload,
    ): Promise<void> {
        if (existingEntity.ownerId !== payload.ownerId) {
            throw new ForbiddenException('You can only publish your own events');
        }

        if (existingEntity.status !== EventStatus.DRAFT) {
            throw new BadRequestException(
                `Cannot publish event in ${existingEntity.status} status. Only draft events can be published.`,
            );
        }
    }

    protected async mapToEntityData(
        _existingEntity: EventEntity,
        _payload: PublishEventCommandPayload,
    ): Promise<DeepPartial<EventEntity>> {
        return { status: EventStatus.PUBLISHED };
    }

    /**
     * Declara la transición DRAFT → PUBLISHED.
     *
     * El diff calculado por el listener incluirá `status: {from, to}`.
     * El action enum aporta la semántica; el diff aporta el detalle técnico.
     */
    protected declareActivity(
        _before: EventEntity,
        after: EventEntity,
        payload: PublishEventCommandPayload,
    ): UpdateEventActivityDeclaration<EventEntity> {
        return {
            eventId: after.id,
            actorUserId: payload.ownerId,
            actorLabel: payload.actorLabel,
            action: EventActivityAction.EVENT_PUBLISHED,
            subjectType: EventActivitySubjectType.EVENT,
            subjectId: after.id,
            subjectLabel: after.title,
            trackableFields: STATUS_TRACKABLE,
        };
    }
}
