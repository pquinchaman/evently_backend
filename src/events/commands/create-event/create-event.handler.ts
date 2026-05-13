import { Injectable } from '@nestjs/common';
import { CommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial, EntityManager } from 'typeorm';
import { CreateEntityHandler } from '../../../shared/cqrs/commands/handlers/create-entity.handler';
import { EventEntity } from '../../../domain/entities/event.entity';
import { CreateEventCommand, CreateEventCommandPayload } from './create-event.command';
import { EventSlugService } from '../../services/event-slug.service';

/**
 * Contexto de creación para el evento.
 * Contiene datos derivados que se calculan antes de crear la entidad.
 */
interface CreateEventCreationContext {
    slug: string;
}

@Injectable()
@CommandHandler(CreateEventCommand)
export class CreateEventHandler extends CreateEntityHandler<
    EventEntity,
    CreateEventCommandPayload,
    CreateEventCommand,
    CreateEventCreationContext
> {
    constructor(
        @InjectRepository(EventEntity)
        protected readonly repository: Repository<EventEntity>,
        protected readonly eventSlugService: EventSlugService,
    ) {
        super(repository);
    }

    /**
     * Resuelve el contexto de creación del evento.
     * Genera el slug único basado en el título del evento.
     */
    protected async resolveCreationContext(
        payload: CreateEventCommandPayload,
        entityManager?: EntityManager,
    ): Promise<CreateEventCreationContext> {
        const repository = this.getRepository(entityManager);
        const baseSlug = this.eventSlugService.generateBaseSlug(payload.title);

        // Buscar slugs existentes que coincidan con el base slug o sus variantes numeradas
        const existingEvents = await repository
            .createQueryBuilder('event')
            .select(['event.slug'])
            .where('event.slug = :baseSlug', { baseSlug })
            .orWhere('event.slug LIKE :pattern', {
                pattern: `${baseSlug}-%`,
            })
            .getMany();

        const slug = this.eventSlugService.resolveNextSlug(
            baseSlug,
            existingEvents.map((event) => event.slug),
        );

        return { slug };
    }

    /**
     * Mapea el payload y el contexto a los datos de la entidad.
     */
    protected async mapToEntityData(
        payload: CreateEventCommandPayload,
        context: CreateEventCreationContext,
    ): Promise<DeepPartial<EventEntity>> {
        return {
            ownerId: payload.ownerId,
            createdById: payload.ownerId,
            title: payload.title,
            slug: context.slug,
            eventType: payload.eventType,
            startsAt: payload.startsAt,
            endsAt: payload.endsAt,
            timeZone: payload.timeZone,
            locationName: payload.locationName,
            locationAddress: payload.locationAddress,
            description: payload.description,
            rsvpEnabled: payload.rsvpEnabled ?? true,
        };
    }

}
