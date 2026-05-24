import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler, EventBus } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, EntityManager, IsNull, Repository } from 'typeorm';
import { UpdateEntityHandler } from '../../../shared/cqrs/commands/handlers/update-entity.handler';
import { UpdateEventActivityDeclaration } from '../../../shared/cqrs/activity/update-event-activity-declaration';
import { GuestEntity } from '../../../domain/entities/guest.entity';
import { EventActivityAction } from '../../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../../domain/enums/event-activity-subject-type.enum';
import {
    ConfirmGuestAttendanceCommand,
    ConfirmGuestAttendanceCommandPayload,
} from './confirm-guest-attendance.command';

interface ConfirmGuestAttendanceContext {
    eventId: string;
}

const ATTENDANCE_TRACKABLE: ReadonlyArray<keyof GuestEntity> = ['willAttend'];

@Injectable()
@CommandHandler(ConfirmGuestAttendanceCommand)
export class ConfirmGuestAttendanceHandler extends UpdateEntityHandler<
    GuestEntity,
    ConfirmGuestAttendanceCommandPayload,
    ConfirmGuestAttendanceCommand,
    ConfirmGuestAttendanceContext
> {
    constructor(
        @InjectRepository(GuestEntity)
        protected readonly repository: Repository<GuestEntity>,
        eventBus: EventBus,
    ) {
        super(repository, eventBus);
    }

    protected async findEntity(
        payload: ConfirmGuestAttendanceCommandPayload,
        entityManager?: EntityManager,
    ): Promise<GuestEntity> {
        const repository = this.getRepository(entityManager);
        const guest = await repository.findOne({
            where: { id: payload.guestId, removedAt: IsNull() },
            relations: { invitationGroup: { event: true } },
        });

        if (!guest) {
            throw new NotFoundException(`Guest with id ${payload.guestId} not found`);
        }

        return guest;
    }

    protected async ensureCanUpdate(
        existingEntity: GuestEntity,
        payload: ConfirmGuestAttendanceCommandPayload,
    ): Promise<void> {
        if (existingEntity.invitationGroup.event.ownerId !== payload.ownerId) {
            throw new ForbiddenException('You can only update guests of your own events');
        }
    }

    protected async resolveUpdateContext(
        existingEntity: GuestEntity,
    ): Promise<ConfirmGuestAttendanceContext> {
        return { eventId: existingEntity.invitationGroup.event.id };
    }

    protected async mapToEntityData(
        _existingEntity: GuestEntity,
        payload: ConfirmGuestAttendanceCommandPayload,
    ): Promise<DeepPartial<GuestEntity>> {
        return { willAttend: payload.willAttend };
    }

    protected declareActivity(
        _before: GuestEntity,
        after: GuestEntity,
        payload: ConfirmGuestAttendanceCommandPayload,
        context: ConfirmGuestAttendanceContext,
    ): UpdateEventActivityDeclaration<GuestEntity> {
        return {
            eventId: context.eventId,
            actorUserId: payload.ownerId,
            actorLabel: payload.actorLabel,
            action: EventActivityAction.GUEST_ATTENDANCE_CONFIRMED,
            subjectType: EventActivitySubjectType.GUEST,
            subjectId: after.id,
            subjectLabel: after.fullName,
            trackableFields: ATTENDANCE_TRACKABLE,
        };
    }
}
