import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { CommandHandler, EventBus } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository, DeepPartial, EntityManager } from 'typeorm';
import { UpdateEntityHandler } from '../../../shared/cqrs/commands/handlers/update-entity.handler';
import { IUpdateActivityLoggable } from '../../../shared/cqrs/activity-logging/update-activity-loggable.interface';
import { EventActivityUpdatedEvent } from '../../../domain/activity/event-activity-updated.event';
import { UpdateEventActivityConfig } from '../../../domain/activity/update-event-activity-config';
import { GuestEntity } from '../../../domain/entities/guest.entity';
import { EventActivityAction } from '../../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../../domain/enums/event-activity-subject-type.enum';
import { UpdateGuestCommand, UpdateGuestCommandPayload } from './update-guest.command';
import { GUEST_TRACKABLE_FIELDS } from '../../constants/guest-trackable-fields';
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';
import { resolveRepository } from '../../../shared/utils/repository.utils';

@Injectable()
@CommandHandler(UpdateGuestCommand)
export class UpdateGuestHandler
    extends UpdateEntityHandler<
        GuestEntity,
        UpdateGuestCommandPayload,
        UpdateGuestCommand
    >
    implements IUpdateActivityLoggable<GuestEntity, UpdateGuestCommandPayload>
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
        payload: UpdateGuestCommandPayload,
        entityManager?: EntityManager,
    ): Promise<GuestEntity> {
        const repository = resolveRepository(this.repository, entityManager);
        const guest = await repository.findOne({
            where: { id: payload.id, removedAt: IsNull() },
            relations: { invitationGroup: { event: true } },
        });

        if (!guest) {
            throw new NotFoundException(`Guest with id ${payload.id} not found`);
        }

        return guest;
    }

    async beforeUpdate(
        existingEntity: GuestEntity,
        payload: UpdateGuestCommandPayload,
        _entityManager?: EntityManager,
    ): Promise<void> {
        await this.eventAccess.authorize({ userId: payload.actorUserId, event: existingEntity.invitationGroup.event, action: EventAction.MANAGE_GUESTS, activeWorkspaceId: payload.workspaceId });

        if (existingEntity.isGroupContact) {
            const resultEmail = payload.email !== undefined ? payload.email : existingEntity.email;
            const resultPhone = payload.phone !== undefined ? payload.phone : existingEntity.phone;

            if (!resultEmail && !resultPhone) {
                throw new BadRequestException(
                    'The group contact must have at least one contact method: email or phone',
                );
            }
        }
    }

    protected async buildEntityData(
        _existingEntity: GuestEntity,
        payload: UpdateGuestCommandPayload,
    ): Promise<DeepPartial<GuestEntity>> {
        const updateData: DeepPartial<GuestEntity> = {};

        if (payload.fullName !== undefined) updateData.fullName = payload.fullName;
        if (payload.ageGroup !== undefined) updateData.ageGroup = payload.ageGroup;
        if (payload.email !== undefined) updateData.email = payload.email;
        if (payload.phone !== undefined) updateData.phone = payload.phone;

        return updateData;
    }

    resolveActivityConfig(
        _before: GuestEntity,
        after: GuestEntity,
        payload: UpdateGuestCommandPayload,
    ): UpdateEventActivityConfig<GuestEntity> {
        return {
            eventId: after.invitationGroup.event.id,
            actorUserId: payload.actorUserId,
            actorLabel: payload.actorLabel,
            action: EventActivityAction.GUEST_UPDATED,
            subjectType: EventActivitySubjectType.GUEST,
            subjectId: after.id,
            subjectLabel: after.fullName,
            trackableFields: GUEST_TRACKABLE_FIELDS,
        };
    }

    protected override async afterUpdate(
        before: GuestEntity,
        saved: GuestEntity,
        payload: UpdateGuestCommandPayload,
        _context: Record<string, never>,
        entityManager?: EntityManager,
    ): Promise<void> {
        this.eventBus.publish(
            new EventActivityUpdatedEvent(before, saved, this.resolveActivityConfig(before, saved, payload), entityManager),
        );
    }
}
