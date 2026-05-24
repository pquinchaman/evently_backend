import {
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { CommandHandler, EventBus } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, EntityManager, Repository } from 'typeorm';
import { CreateEntityHandler } from '../../../shared/cqrs/commands/handlers/create-entity.handler';
import { CreateEventActivityDeclaration } from '../../../shared/cqrs/activity/create-event-activity-declaration';
import { GuestEntity } from '../../../domain/entities/guest.entity';
import { InvitationGroupEntity } from '../../../domain/entities/invitation-group.entity';
import { GuestAgeGroup } from '../../../domain/enums/guest-age-group.enum';
import { EventActivityAction } from '../../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../../domain/enums/event-activity-subject-type.enum';
import { AddGuestCommand, AddGuestCommandPayload } from './add-guest.command';

/**
 * Contexto de creación del guest.
 * `eventId` se resuelve durante `ensureCanCreate` (cuando ya cargamos el grupo
 * con su evento padre) y se propaga al hook de activity timeline vía el contexto.
 */
interface AddGuestCreationContext {
    eventId: string;
}

@Injectable()
@CommandHandler(AddGuestCommand)
export class AddGuestHandler extends CreateEntityHandler<
    GuestEntity,
    AddGuestCommandPayload,
    AddGuestCommand,
    AddGuestCreationContext
> {
    constructor(
        @InjectRepository(GuestEntity)
        repository: Repository<GuestEntity>,
        @InjectRepository(InvitationGroupEntity)
        private readonly invitationGroupRepository: Repository<InvitationGroupEntity>,
        eventBus: EventBus,
    ) {
        super(repository, eventBus);
    }

    protected async ensureCanCreate(
        payload: AddGuestCommandPayload,
        entityManager?: EntityManager,
    ): Promise<void> {
        const repo = entityManager
            ? entityManager.getRepository(InvitationGroupEntity)
            : this.invitationGroupRepository;

        const group = await repo.findOne({
            where: { id: payload.groupId, archivedAt: null },
            relations: { event: true },
        });

        if (!group) {
            throw new NotFoundException(
                `Invitation group with id ${payload.groupId} not found`,
            );
        }

        if (group.event.ownerId !== payload.ownerId) {
            throw new ForbiddenException(
                'You can only add guests to invitation groups of your own events',
            );
        }
    }

    /**
     * Resuelve el `eventId` para que el timeline pueda anclarlo al evento padre.
     *
     * Se hace una consulta adicional aquí (en vez de stashear el grupo de
     * `ensureCanCreate`) para mantener cada hook con responsabilidad única:
     * validación vs. resolución de datos derivados.
     */
    protected async resolveCreationContext(
        payload: AddGuestCommandPayload,
        entityManager?: EntityManager,
    ): Promise<AddGuestCreationContext> {
        const repo = entityManager
            ? entityManager.getRepository(InvitationGroupEntity)
            : this.invitationGroupRepository;

        const group = await repo.findOne({
            where: { id: payload.groupId },
            select: { id: true, eventId: true },
        });

        // ensureCanCreate ya validó que el grupo existe; este findOne no debería fallar
        return { eventId: group!.eventId };
    }

    protected async mapToEntityData(
        payload: AddGuestCommandPayload,
    ): Promise<DeepPartial<GuestEntity>> {
        return {
            invitationGroupId: payload.groupId,
            fullName: payload.fullName,
            ageGroup: payload.ageGroup ?? GuestAgeGroup.ADULT,
            isGroupContact: false,
            email: payload.email ?? null,
            phone: payload.phone ?? null,
        };
    }

    /**
     * Declara la activity de alta de invitado.
     *
     * El subject es el guest pero el scope (timeline) es el evento padre,
     * resuelto en `resolveCreationContext`.
     */
    protected declareActivity(
        created: GuestEntity,
        payload: AddGuestCommandPayload,
        context: AddGuestCreationContext,
    ): CreateEventActivityDeclaration {
        return {
            eventId: context.eventId,
            actorUserId: payload.ownerId,
            actorLabel: payload.actorLabel,
            action: EventActivityAction.GUEST_ADDED,
            subjectType: EventActivitySubjectType.GUEST,
            subjectId: created.id,
            subjectLabel: created.fullName,
            snapshot: {
                ageGroup: created.ageGroup,
                invitationGroupId: created.invitationGroupId,
            },
        };
    }
}
