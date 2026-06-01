import {
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { DataSource, EntityManager } from 'typeorm';
import { EventCollaboratorEntity } from '../../../domain/entities/event-collaborator.entity';
import { EventEntity } from '../../../domain/entities/event.entity';
import { GuestEntity } from '../../../domain/entities/guest.entity';
import { InvitationGroupEntity } from '../../../domain/entities/invitation-group.entity';
import { RsvpEntity } from '../../../domain/entities/rsvp.entity';
import { GuestAgeGroup } from '../../../domain/enums/guest-age-group.enum';
import { RsvpStatus } from '../../../domain/enums/rsvp-status.enum';
import { EventActivityAction } from '../../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../../domain/enums/event-activity-subject-type.enum';
import { EventActivityCreatedEvent } from '../../../domain/activity/event-activity-created.event';
import { CreateEventActivityConfig } from '../../../domain/activity/create-event-activity-config';
import {
    CreateInvitationGroupCommand,
    CreateInvitationGroupCommandPayload,
} from './create-invitation-group.command';
import { InvitationCodeService } from '../../services/invitation-code.service';

interface CreateInvitationGroupContext {
    invitationCode: string;
    companionLimit: number;
}

/**
 * Handler para crear un grupo de invitación con su guest contacto y RSVP inicial.
 *
 * Este handler implementa un caso de uso compuesto que crea una unidad de invitación
 * válida completa en una sola transacción:
 * 1. Valida que el evento exista y pertenezca al usuario autenticado
 * 2. Genera un código de invitación único
 * 3. Crea el grupo de invitación
 * 4. Crea el guest contacto del grupo (isGroupContact: true) — corresponde al campo primaryGuest del request
 * 5. Crea el RSVP inicial en estado pending
 *
 * Este es un custom handler, no usa CreateEntityHandler base porque el caso de uso
 * no es crear una entidad aislada sino un agregado inicial válido que debe cumplir
 * las invariantes del dominio desde su creación.
 */
@Injectable()
@CommandHandler(CreateInvitationGroupCommand)
export class CreateInvitationGroupHandler
    implements
        ICommandHandler<CreateInvitationGroupCommand, InvitationGroupEntity>
{
    constructor(
        private readonly invitationCodeService: InvitationCodeService,
        private readonly dataSource: DataSource,
        private readonly eventBus: EventBus,
    ) {}

    async execute(
        command: CreateInvitationGroupCommand,
    ): Promise<InvitationGroupEntity> {
        const { payload } = command;

        const result = await this.dataSource.transaction(async (manager) => {
            await this.ensureCanCreate(payload, manager);

            const context = await this.resolveCreationContext(
                payload,
                manager,
            );

            const invitationGroup = await this.createInvitationGroup(
                payload,
                context,
                manager,
            );

            await this.createGroupContact(payload, invitationGroup, manager);

            await this.createInitialRsvp(invitationGroup, manager);

            return manager.findOne(InvitationGroupEntity, {
                where: { id: invitationGroup.id },
                relations: { guests: true, rsvp: true },
            }) as Promise<InvitationGroupEntity>;
        });

        // Activity timeline — manual publish (handler compuesto, no usa CreateEntityHandler).
        // Se publica fuera de la TX: ver ADR-004 sobre la limitación de atomicidad de EventBus.
        const groupActivityConfig: CreateEventActivityConfig = {
            eventId: payload.eventId,
            actorUserId: payload.actorUserId,
            actorLabel: payload.actorLabel,
            action: EventActivityAction.INVITATION_GROUP_CREATED,
            subjectType: EventActivitySubjectType.INVITATION_GROUP,
            subjectId: result.id,
            subjectLabel: result.label ?? result.code,
            snapshot: {
                invitationCode: result.code,
                companionLimit: result.companionLimit,
                primaryGuestName: payload.primaryGuest.fullName,
            },
        };
        this.eventBus.publish(new EventActivityCreatedEvent(result, groupActivityConfig));

        const primaryGuest = result.guests.find((g) => g.isGroupContact);
        if (primaryGuest) {
            this.eventBus.publish(
                new EventActivityCreatedEvent(primaryGuest, {
                    eventId: payload.eventId,
                    actorUserId: payload.actorUserId,
                    actorLabel: payload.actorLabel,
                    action: EventActivityAction.GUEST_ADDED,
                    subjectType: EventActivitySubjectType.GUEST,
                    subjectId: primaryGuest.id,
                    subjectLabel: primaryGuest.fullName,
                    snapshot: {
                        ageGroup: primaryGuest.ageGroup,
                        invitationGroupId: primaryGuest.invitationGroupId,
                    },
                }),
            );
            this.eventBus.publish(
                new EventActivityCreatedEvent(primaryGuest, {
                    eventId: payload.eventId,
                    actorUserId: payload.actorUserId,
                    actorLabel: payload.actorLabel,
                    action: EventActivityAction.GUEST_PROMOTED_TO_CONTACT,
                    subjectType: EventActivitySubjectType.GUEST,
                    subjectId: primaryGuest.id,
                    subjectLabel: primaryGuest.fullName,
                    snapshot: {
                        invitationGroupId: primaryGuest.invitationGroupId,
                    },
                }),
            );
        }

        return result;
    }

    private async ensureCanCreate(
        payload: CreateInvitationGroupCommandPayload,
        entityManager: EntityManager,
    ): Promise<void> {
        const event = await entityManager.getRepository(EventEntity).findOne({
            where: { id: payload.eventId },
        });

        if (!event) {
            throw new NotFoundException(
                `Event with id ${payload.eventId} not found`,
            );
        }

        const isOwner = event.workspaceId === payload.workspaceId;
        if (isOwner) return;

        const isCollaborator = await entityManager
            .getRepository(EventCollaboratorEntity)
            .existsBy({ eventId: payload.eventId, userId: payload.actorUserId, deletedAt: null });

        if (!isCollaborator) {
            throw new ForbiddenException(
                'You can only create invitation groups for your own events',
            );
        }
    }

    /**
     * Resuelve el contexto de creación generando el código único de invitación.
     */
    private async resolveCreationContext(
        payload: CreateInvitationGroupCommandPayload,
        entityManager: EntityManager,
    ): Promise<CreateInvitationGroupContext> {
        const invitationCode =
            await this.invitationCodeService.generateUnique(entityManager);

        return {
            invitationCode,
            companionLimit: payload.companionLimit ?? 0,
        };
    }

    /**
     * Crea el grupo de invitación con los datos proporcionados.
     */
    private async createInvitationGroup(
        payload: CreateInvitationGroupCommandPayload,
        context: CreateInvitationGroupContext,
        entityManager: EntityManager,
    ): Promise<InvitationGroupEntity> {
        const repository = entityManager.getRepository(InvitationGroupEntity);

        const entity = repository.create({
            eventId: payload.eventId,
            code: context.invitationCode,
            label: payload.label ?? null,
            companionLimit: context.companionLimit,
        });

        return repository.save(entity);
    }

    /**
     * Crea el guest contacto del grupo (isGroupContact: true).
     * Corresponde al campo primaryGuest del request.
     */
    private async createGroupContact(
        payload: CreateInvitationGroupCommandPayload,
        invitationGroup: InvitationGroupEntity,
        entityManager: EntityManager,
    ): Promise<GuestEntity> {
        const repository = entityManager.getRepository(GuestEntity);

        const guest = repository.create({
            invitationGroupId: invitationGroup.id,
            fullName: payload.primaryGuest.fullName,
            ageGroup: payload.primaryGuest.ageGroup ?? GuestAgeGroup.ADULT,
            email: payload.primaryGuest.email ?? null,
            phone: payload.primaryGuest.phone ?? null,
            isGroupContact: true,
        });

        return repository.save(guest);
    }

    /**
     * Crea el RSVP inicial en estado pending con contadores en cero.
     */
    private async createInitialRsvp(
        invitationGroup: InvitationGroupEntity,
        entityManager: EntityManager,
    ): Promise<RsvpEntity> {
        const repository = entityManager.getRepository(RsvpEntity);

        const rsvp = repository.create({
            invitationGroupId: invitationGroup.id,
            status: RsvpStatus.PENDING,
            confirmedGuestCount: 0,
            confirmedCompanions: 0,
            confirmedAt: null,
        });

        return repository.save(rsvp);
    }
}
