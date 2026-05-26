import {
    BadRequestException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { CommandHandler, EventBus } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial, EntityManager } from 'typeorm';
import { UpdateEntityHandler } from '../../../shared/cqrs/commands/handlers/update-entity.handler';
import { IUpdateActivityLoggable } from '../../../shared/cqrs/activity-logging/update-activity-loggable.interface';
import { EventActivityUpdatedEvent } from '../../../domain/activity/event-activity-updated.event';
import { UpdateEventActivityConfig } from '../../../domain/activity/update-event-activity-config';
import { InvitationGroupEntity } from '../../../domain/entities/invitation-group.entity';
import { RsvpStatus } from '../../../domain/enums/rsvp-status.enum';
import { EventActivityAction } from '../../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../../domain/enums/event-activity-subject-type.enum';
import {
    UpdateInvitationGroupCommand,
    UpdateInvitationGroupCommandPayload,
} from './update-invitation-group.command';
import { INVITATION_GROUP_TRACKABLE_FIELDS } from '../../constants/invitation-group-trackable-fields';
import { resolveRepository } from '../../../shared/utils/repository.utils';
@Injectable()
@CommandHandler(UpdateInvitationGroupCommand)
export class UpdateInvitationGroupHandler
    extends UpdateEntityHandler<
        InvitationGroupEntity,
        UpdateInvitationGroupCommandPayload,
        UpdateInvitationGroupCommand
    >
    implements IUpdateActivityLoggable<InvitationGroupEntity, UpdateInvitationGroupCommandPayload>
{
    constructor(
        @InjectRepository(InvitationGroupEntity)
        protected readonly repository: Repository<InvitationGroupEntity>,
        private readonly eventBus: EventBus,
    ) {
        super(repository);
    }

    protected async findEntity(
        payload: UpdateInvitationGroupCommandPayload,
        entityManager?: EntityManager,
    ): Promise<InvitationGroupEntity> {
        const repository = resolveRepository(this.repository, entityManager);
        const group = await repository.findOne({
            where: { id: payload.id, archivedAt: null },
            relations: { event: true, rsvp: true },
        });

        if (!group) {
            throw new NotFoundException(`Invitation group with id ${payload.id} not found`);
        }

        return group;
    }

    async beforeUpdate(
        existingEntity: InvitationGroupEntity,
        payload: UpdateInvitationGroupCommandPayload,
        _entityManager?: EntityManager,
    ): Promise<void> {
        if (existingEntity.event.ownerId !== payload.ownerId) {
            throw new ForbiddenException('You can only update invitation groups for your own events');
        }

        if (
            payload.openCompanionCapacity !== undefined &&
            existingEntity.rsvp?.status === RsvpStatus.CONFIRMED &&
            payload.openCompanionCapacity < existingEntity.rsvp.confirmedOpenCompanionCount
        ) {
            throw new BadRequestException(
                'Cannot reduce open companion capacity below the number of confirmed companions',
            );
        }
    }

    protected async buildEntityData(
        _existingEntity: InvitationGroupEntity,
        payload: UpdateInvitationGroupCommandPayload,
    ): Promise<DeepPartial<InvitationGroupEntity>> {
        const updateData: DeepPartial<InvitationGroupEntity> = {};

        if (payload.invitationLabel !== undefined) updateData.invitationLabel = payload.invitationLabel;
        if (payload.openCompanionCapacity !== undefined) updateData.openCompanionCapacity = payload.openCompanionCapacity;

        return updateData;
    }

    resolveActivityConfig(
        before: InvitationGroupEntity,
        after: InvitationGroupEntity,
        payload: UpdateInvitationGroupCommandPayload,
    ): UpdateEventActivityConfig<InvitationGroupEntity> {
        return {
            eventId: before.event.id,
            actorUserId: payload.ownerId,
            actorLabel: payload.actorLabel,
            action: EventActivityAction.INVITATION_GROUP_UPDATED,
            subjectType: EventActivitySubjectType.INVITATION_GROUP,
            subjectId: after.id,
            subjectLabel: after.invitationLabel ?? after.invitationCode,
            trackableFields: INVITATION_GROUP_TRACKABLE_FIELDS,
        };
    }

    protected override async afterUpdate(
        before: InvitationGroupEntity,
        saved: InvitationGroupEntity,
        payload: UpdateInvitationGroupCommandPayload,
        _context: Record<string, never>,
        entityManager?: EntityManager,
    ): Promise<void> {
        this.eventBus.publish(
            new EventActivityUpdatedEvent(before, saved, this.resolveActivityConfig(before, saved, payload), entityManager),
        );
    }
}
