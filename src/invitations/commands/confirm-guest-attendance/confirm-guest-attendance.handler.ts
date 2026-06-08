import { Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler, EventBus } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, EntityManager, IsNull, Repository } from 'typeorm';
import { UpdateEntityHandler } from '../../../shared/cqrs/commands/handlers/update-entity.handler';
import { IUpdateActivityLoggable } from '../../../shared/cqrs/activity-logging/update-activity-loggable.interface';
import { EventActivityUpdatedEvent } from '../../../domain/activity/event-activity-updated.event';
import { UpdateEventActivityConfig } from '../../../domain/activity/update-event-activity-config';
import { GuestEntity } from '../../../domain/entities/guest.entity';
import { EventActivityAction } from '../../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../../domain/enums/event-activity-subject-type.enum';
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';
import { resolveRepository } from '../../../shared/utils/repository.utils';
import {
    ConfirmGuestAttendanceCommand,
    ConfirmGuestAttendanceCommandPayload,
} from './confirm-guest-attendance.command';

const ATTENDANCE_TRACKABLE: ReadonlyArray<keyof GuestEntity> = ['isAttending'];

@Injectable()
@CommandHandler(ConfirmGuestAttendanceCommand)
export class ConfirmGuestAttendanceHandler
    extends UpdateEntityHandler<
        GuestEntity,
        ConfirmGuestAttendanceCommandPayload,
        ConfirmGuestAttendanceCommand
    >
    implements IUpdateActivityLoggable<GuestEntity, ConfirmGuestAttendanceCommandPayload>
{
    constructor(
        @InjectRepository(GuestEntity)
        protected readonly repository: Repository<GuestEntity>,
        private readonly eventBus: EventBus,
        private readonly eventAccess: EventAccessService,
    ) {
        super(repository);
    }

    protected async findEntity(
        payload: ConfirmGuestAttendanceCommandPayload,
        entityManager?: EntityManager,
    ): Promise<GuestEntity> {
        const repository = resolveRepository(this.repository, entityManager);
        const guest = await repository.findOne({
            where: { id: payload.guestId, removedAt: IsNull() },
            relations: { invitationGroup: { event: true } },
        });

        if (!guest) {
            throw new NotFoundException(`Guest with id ${payload.guestId} not found`);
        }

        return guest;
    }

    async beforeUpdate(
        existingEntity: GuestEntity,
        payload: ConfirmGuestAttendanceCommandPayload,
        _entityManager?: EntityManager,
    ): Promise<void> {
        await this.eventAccess.authorize({ userId: payload.actorUserId, event: existingEntity.invitationGroup.event, action: EventAction.MANAGE_GUESTS, activeWorkspaceId: payload.workspaceId });
    }

    protected async buildEntityData(
        _existingEntity: GuestEntity,
        payload: ConfirmGuestAttendanceCommandPayload,
    ): Promise<DeepPartial<GuestEntity>> {
        return { isAttending: payload.isAttending };
    }

    resolveActivityConfig(
        _before: GuestEntity,
        after: GuestEntity,
        payload: ConfirmGuestAttendanceCommandPayload,
    ): UpdateEventActivityConfig<GuestEntity> {
        return {
            eventId: after.invitationGroup.event.id,
            actorUserId: payload.actorUserId,
            actorLabel: payload.actorLabel,
            action: EventActivityAction.GUEST_ATTENDANCE_CONFIRMED,
            subjectType: EventActivitySubjectType.GUEST,
            subjectId: after.id,
            subjectLabel: after.fullName,
            trackableFields: ATTENDANCE_TRACKABLE,
        };
    }

    protected override async afterUpdate(
        before: GuestEntity,
        saved: GuestEntity,
        payload: ConfirmGuestAttendanceCommandPayload,
        _context: Record<string, never>,
        entityManager?: EntityManager,
    ): Promise<void> {
        this.eventBus.publish(
            new EventActivityUpdatedEvent(before, saved, this.resolveActivityConfig(before, saved, payload), entityManager),
        );
    }
}
