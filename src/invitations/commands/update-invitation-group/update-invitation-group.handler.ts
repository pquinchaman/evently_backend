import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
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
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';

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
        private readonly eventAccess: EventAccessService,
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
        await this.eventAccess.authorize({ userId: payload.actorUserId, event: existingEntity.event, action: EventAction.MANAGE_GUESTS, activeWorkspaceId: payload.workspaceId });

        if (
            payload.companionLimit !== undefined &&
            existingEntity.rsvp?.status === RsvpStatus.CONFIRMED &&
            payload.companionLimit < existingEntity.rsvp.confirmedCompanions
        ) {
            throw new BadRequestException(
                'Cannot reduce companion limit below the number of confirmed companions',
            );
        }
    }

    protected async buildEntityData(
        _existingEntity: InvitationGroupEntity,
        payload: UpdateInvitationGroupCommandPayload,
    ): Promise<DeepPartial<InvitationGroupEntity>> {
        const updateData: DeepPartial<InvitationGroupEntity> = {};

        if (payload.label !== undefined) updateData.label = payload.label;
        if (payload.companionLimit !== undefined) updateData.companionLimit = payload.companionLimit;

        return updateData;
    }

    resolveActivityConfig(
        before: InvitationGroupEntity,
        after: InvitationGroupEntity,
        payload: UpdateInvitationGroupCommandPayload,
    ): UpdateEventActivityConfig<InvitationGroupEntity> {
        return {
            eventId: before.event.id,
            actorUserId: payload.actorUserId,
            actorLabel: payload.actorLabel,
            action: EventActivityAction.INVITATION_GROUP_UPDATED,
            subjectType: EventActivitySubjectType.INVITATION_GROUP,
            subjectId: after.id,
            subjectLabel: after.label ?? after.code,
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
