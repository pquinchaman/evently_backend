import { EntityManager, FindOptionsRelations } from 'typeorm';
import { FindOneEntityQueryLike } from '../../../shared/cqrs/queries/handlers/find-one-entity.handler';
import { EventEntity } from '../../../domain/entities/event.entity';

/**
 * Payload para FindOneEventQuery.
 */
export interface FindOneEventQueryPayload {
    /**
     * Filtro where para buscar el evento.
     * Generalmente: { id: string } o { slug: string }
     */
    where: Partial<EventEntity>;

    /**
     * Relaciones a cargar (opcional).
     * Si no se especifica, se usan las relaciones por defecto del handler.
     */
    relations?: string[] | FindOptionsRelations<EventEntity>;

    /**
     * Si incluir entidades eliminadas (soft-delete).
     * Default: false
     */
    withDeleted?: boolean;

    /**
     * EntityManager para contexto transaccional (opcional).
     */
    entityManager?: EntityManager;
}

/**
 * Query para buscar un único evento.
 *
 * Soporta búsqueda por cualquier criterio where, pero los más comunes son:
 * - Por ID: { where: { id: 'uuid' } }
 * - Por slug: { where: { slug: 'my-event' } }
 *
 * El handler carga relaciones por defecto si no se especifican explícitamente.
 *
 * @example
 * ```typescript
 * // Buscar por ID
 * const event = await queryBus.execute(
 *   new FindOneEventQuery({
 *     where: { id: 'event-uuid' }
 *   })
 * );
 *
 * // Buscar por slug
 * const event = await queryBus.execute(
 *   new FindOneEventQuery({
 *     where: { slug: 'my-event-2026' }
 *   })
 * );
 * ```
 */
export class FindOneEventQuery implements FindOneEntityQueryLike<EventEntity> {
    public readonly where: Partial<EventEntity>;
    public readonly relations?: string[] | FindOptionsRelations<EventEntity>;
    public readonly withDeleted?: boolean;
    public readonly entityManager?: EntityManager;

    constructor(payload: FindOneEventQueryPayload) {
        this.where = payload.where;
        this.relations = payload.relations;
        this.withDeleted = payload.withDeleted;
        this.entityManager = payload.entityManager;
    }
}
