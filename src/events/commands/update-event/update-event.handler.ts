import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { CommandHandler, EventBus } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial, EntityManager } from 'typeorm';
import { UpdateEntityHandler } from '../../../shared/cqrs/commands/handlers/update-entity.handler';
import { UpdateEventActivityDeclaration } from '../../../shared/cqrs/activity/update-event-activity-declaration';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventActivityAction } from '../../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../../domain/enums/event-activity-subject-type.enum';
import { UpdateEventCommand, UpdateEventCommandPayload } from './update-event.command';
import { EventSlugService } from '../../services/event-slug.service';
import { EVENT_TRACKABLE_FIELDS } from '../../constants/event-trackable-fields';

/**
 * Contexto de actualización para el evento.
 * Contiene datos derivados que se calculan durante la actualización.
 */
interface UpdateEventUpdateContext {
    slug?: string;
}

@Injectable()
@CommandHandler(UpdateEventCommand)
export class UpdateEventHandler extends UpdateEntityHandler<
    EventEntity,
    UpdateEventCommandPayload,
    UpdateEventCommand,
    UpdateEventUpdateContext
> {
    constructor(
        @InjectRepository(EventEntity)
        protected readonly repository: Repository<EventEntity>,
        protected readonly eventSlugService: EventSlugService,
        eventBus: EventBus,
    ) {
        super(repository, eventBus);
    }

    /**
     * Busca el evento existente por ID.
     * Lanza NotFoundException si no se encuentra.
     */
    protected async findEntity(
        payload: UpdateEventCommandPayload,
        entityManager?: EntityManager,
    ): Promise<EventEntity> {
        const repository = this.getRepository(entityManager);
        const event = await repository.findOne({
            where: { id: payload.id },
        });

        if (!event) {
            throw new NotFoundException(`Event with id ${payload.id} not found`);
        }

        return event;
    }

    /**
     * Valida que el usuario actual sea el propietario del evento.
     * Lanza ForbiddenException si el usuario no tiene permisos.
     */
    protected async ensureCanUpdate(
        existingEntity: EventEntity,
        payload: UpdateEventCommandPayload,
        entityManager?: EntityManager,
    ): Promise<void> {
        if (existingEntity.ownerId !== payload.ownerId) {
            throw new ForbiddenException(
                'You can only update your own events',
            );
        }
    }

    /**
     * Resuelve el contexto de actualización.
     * Si se actualiza el título, genera un nuevo slug único.
     */
    protected async resolveUpdateContext(
        existingEntity: EventEntity,
        payload: UpdateEventCommandPayload,
        entityManager?: EntityManager,
    ): Promise<UpdateEventUpdateContext> {
        const context: UpdateEventUpdateContext = {};

        const hasTitleChanged = this.hasChanged(
            payload.title,
            existingEntity.title,
        );

        // Solo generar nuevo slug si el título fue enviado y realmente cambió
        if (hasTitleChanged) {
            const repository = this.getRepository(entityManager);
            const baseSlug = this.eventSlugService.generateBaseSlug(payload.title);

            // Buscar slugs existentes (excluyendo el slug actual del evento)
            const existingEvents = await repository
                .createQueryBuilder('event')
                .select(['event.slug'])
                .where('event.slug = :baseSlug', { baseSlug })
                .orWhere('event.slug LIKE :pattern', {
                    pattern: `${baseSlug}-%`,
                })
                .andWhere('event.id != :currentEventId', {
                    currentEventId: existingEntity.id,
                })
                .getMany();

            context.slug = this.eventSlugService.resolveNextSlug(
                baseSlug,
                existingEvents.map((event) => event.slug),
            );
        }

        return context;
    }

    /**
     * Mapea el payload y el contexto a los datos de actualización de la entidad.
     * Solo incluye los campos que fueron proporcionados en el payload.
     */
    protected async mapToEntityData(
        existingEntity: EventEntity,
        payload: UpdateEventCommandPayload,
        context: UpdateEventUpdateContext,
    ): Promise<DeepPartial<EventEntity>> {
        const updateData: DeepPartial<EventEntity> = {};

        // Solo incluir campos que están presentes en el payload
        if (payload.title !== undefined) {
            updateData.title = payload.title;
        }

        if (context.slug !== undefined) {
            updateData.slug = context.slug;
        }

        if (payload.eventType !== undefined) {
            updateData.eventType = payload.eventType;
        }

        if (payload.startsAt !== undefined) {
            updateData.startsAt = payload.startsAt;
        }

        if (payload.endsAt !== undefined) {
            updateData.endsAt = payload.endsAt;
        }

        if (payload.timeZone !== undefined) {
            updateData.timeZone = payload.timeZone;
        }

        if (payload.locationName !== undefined) {
            updateData.locationName = payload.locationName;
        }

        if (payload.locationAddress !== undefined) {
            updateData.locationAddress = payload.locationAddress;
        }

        if (payload.description !== undefined) {
            updateData.description = payload.description;
        }

        if (payload.rsvpEnabled !== undefined) {
            updateData.rsvpEnabled = payload.rsvpEnabled;
        }

        // Actualizar updatedById
        updateData.updatedById = payload.updatedById;

        return updateData;
    }

    /**
     * Declara la activity a registrar cuando un evento se actualiza.
     *
     * El listener `EntityUpdatedActivityHandler` calcula el diff con
     * `EVENT_TRACKABLE_FIELDS` y omite la escritura si nada relevante cambió.
     */
    protected declareActivity(
        _before: EventEntity,
        after: EventEntity,
        payload: UpdateEventCommandPayload,
        _context: UpdateEventUpdateContext,
    ): UpdateEventActivityDeclaration<EventEntity> {
        return {
            eventId: after.id,
            actorUserId: payload.updatedById,
            actorLabel: payload.actorLabel,
            action: EventActivityAction.EVENT_UPDATED,
            subjectType: EventActivitySubjectType.EVENT,
            subjectId: after.id,
            subjectLabel: after.title,
            trackableFields: EVENT_TRACKABLE_FIELDS,
        };
    }
}
