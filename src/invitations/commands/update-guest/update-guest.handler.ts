import {
    BadRequestException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { CommandHandler, EventBus } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository, DeepPartial, EntityManager } from 'typeorm';
import { UpdateEntityHandler } from '../../../shared/cqrs/commands/handlers/update-entity.handler';
import { UpdateEventActivityDeclaration } from '../../../shared/cqrs/activity/update-event-activity-declaration';
import { GuestEntity } from '../../../domain/entities/guest.entity';
import { EventActivityAction } from '../../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../../domain/enums/event-activity-subject-type.enum';
import { UpdateGuestCommand, UpdateGuestCommandPayload } from './update-guest.command';
import { GUEST_TRACKABLE_FIELDS } from '../../constants/guest-trackable-fields';

/**
 * Contexto de update del guest.
 * `eventId` se resuelve durante `resolveUpdateContext` (cuando ya tenemos el guest
 * cargado con relations) y se propaga al hook del timeline.
 */
interface UpdateGuestUpdateContext {
    eventId: string;
}

@Injectable()
@CommandHandler(UpdateGuestCommand)
export class UpdateGuestHandler extends UpdateEntityHandler<
    GuestEntity,
    UpdateGuestCommandPayload,
    UpdateGuestCommand,
    UpdateGuestUpdateContext
> {
    constructor(
        @InjectRepository(GuestEntity)
        protected readonly repository: Repository<GuestEntity>,
        eventBus: EventBus,
    ) {
        super(repository, eventBus);
    }

    protected async findEntity(
        payload: UpdateGuestCommandPayload,
        entityManager?: EntityManager,
    ): Promise<GuestEntity> {
        const repository = this.getRepository(entityManager);
        const guest = await repository.findOne({
            where: { id: payload.id, removedAt: IsNull() },
            relations: { invitationGroup: { event: true } },
        });

        if (!guest) {
            throw new NotFoundException(`Guest with id ${payload.id} not found`);
        }

        return guest;
    }

    protected async ensureCanUpdate(
        existingEntity: GuestEntity,
        payload: UpdateGuestCommandPayload,
    ): Promise<void> {
        if (existingEntity.invitationGroup.event.ownerId !== payload.ownerId) {
            throw new ForbiddenException(
                'You can only update guests of your own events',
            );
        }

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

    /**
     * Captura el `eventId` para anclar el timeline al evento padre.
     * El dato ya está cargado en `existingEntity` gracias a las relations de `findEntity`.
     */
    protected async resolveUpdateContext(
        existingEntity: GuestEntity,
    ): Promise<UpdateGuestUpdateContext> {
        return { eventId: existingEntity.invitationGroup.event.id };
    }

    protected async mapToEntityData(
        _existingEntity: GuestEntity,
        payload: UpdateGuestCommandPayload,
    ): Promise<DeepPartial<GuestEntity>> {
        const updateData: DeepPartial<GuestEntity> = {};

        if (payload.fullName !== undefined) {
            updateData.fullName = payload.fullName;
        }

        if (payload.ageGroup !== undefined) {
            updateData.ageGroup = payload.ageGroup;
        }

        if (payload.email !== undefined) {
            updateData.email = payload.email;
        }

        if (payload.phone !== undefined) {
            updateData.phone = payload.phone;
        }

        return updateData;
    }

    protected declareActivity(
        _before: GuestEntity,
        after: GuestEntity,
        payload: UpdateGuestCommandPayload,
        context: UpdateGuestUpdateContext,
    ): UpdateEventActivityDeclaration<GuestEntity> {
        return {
            eventId: context.eventId,
            actorUserId: payload.ownerId,
            actorLabel: payload.actorLabel,
            action: EventActivityAction.GUEST_UPDATED,
            subjectType: EventActivitySubjectType.GUEST,
            subjectId: after.id,
            subjectLabel: after.fullName,
            trackableFields: GUEST_TRACKABLE_FIELDS,
        };
    }
}
