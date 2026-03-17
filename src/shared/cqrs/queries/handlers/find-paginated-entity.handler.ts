import { IQueryHandler } from '@nestjs/cqrs';
import { Repository, SelectQueryBuilder, FindOptionsRelations } from 'typeorm';
import { PaginatedResult } from '../../../pagination/paginated-result.interface';
import { TransactionalQueryHandler } from './transactional-query.handler';

/**
 * Definición de la query de paginación base.
 * Las queries concretas deben extender esta estructura.
 */
export interface FindPaginatedEntityQueryLike {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
    filters?: Record<string, any>;
}

/**
 * Handler abstracto base para queries de búsqueda paginada de entidades.
 *
 * Proporciona funcionalidad estándar para búsquedas paginadas:
 * - Paginación con page y limit
 * - Ordenamiento flexible por campo (soporta campos de relaciones)
 * - Filtros personalizados mediante hook
 * - Metadatos de paginación (total, lastPage, etc)
 *
 * **Importante:**
 * - Esta clase es abstracta y NO debe tener @Injectable()
 * - Solo las clases concretas que la extienden llevan @Injectable() y @QueryHandler()
 * - Las clases hijas DEBEN implementar applyCustomFilters()
 * - Las clases hijas DEBEN implementar applyDefaultSorting()
 *
 * @template TEntity - Tipo de la entidad de dominio
 * @template TFilters - Tipo de los filtros personalizados
 * @template TQuery - Tipo de la query
 *
 * @example
 * ```typescript
 * @Injectable()
 * @QueryHandler(FindPaginatedEventsQuery)
 * export class FindPaginatedEventsHandler extends FindPaginatedEntityHandler<
 *   EventEntity,
 *   EventFilters,
 *   FindPaginatedEventsQuery
 * > {
 *   constructor(
 *     @InjectRepository(EventEntity)
 *     repository: Repository<EventEntity>,
 *   ) {
 *     super(repository, 'event');
 *   }
 *
 *   protected async applyCustomFilters(
 *     qb: SelectQueryBuilder<EventEntity>,
 *     filters?: EventFilters,
 *   ): Promise<void> {
 *     if (filters?.userId) {
 *       qb.andWhere('event.userId = :userId', { userId: filters.userId });
 *     }
 *     if (filters?.eventType) {
 *       qb.andWhere('event.eventType = :eventType', { eventType: filters.eventType });
 *     }
 *   }
 *
 *   protected applyDefaultSorting(qb: SelectQueryBuilder<EventEntity>): void {
 *     qb.orderBy('event.eventDate', 'DESC');
 *   }
 * }
 * ```
 */
export abstract class FindPaginatedEntityHandler<
    TEntity,
    TFilters = Record<string, any>,
    TQuery extends FindPaginatedEntityQueryLike = FindPaginatedEntityQueryLike,
> extends TransactionalQueryHandler<TEntity>
{
    constructor(
        protected readonly repository: Repository<TEntity>,
        protected readonly alias: string,
    ) {
        super(repository);
    }

    /**
     * Aplica filtros personalizados al query builder.
     *
     * Este método DEBE ser implementado por las clases hijas para aplicar
     * filtros específicos de la entidad usando el query builder.
     *
     * @param qb - QueryBuilder con el alias configurado
     * @param filters - Filtros personalizados de la query (opcional)
     *
     * @example
     * ```typescript
     * protected async applyCustomFilters(
     *   qb: SelectQueryBuilder<EventEntity>,
     *   filters?: EventFilters,
     * ): Promise<void> {
     *   if (filters?.userId) {
     *     qb.andWhere('event.userId = :userId', { userId: filters.userId });
     *   }
     *   if (filters?.rsvpEnabled !== undefined) {
     *     qb.andWhere('event.rsvpEnabled = :rsvpEnabled', {
     *       rsvpEnabled: filters.rsvpEnabled
     *     });
     *   }
     *   if (filters?.search) {
     *     qb.andWhere('(event.title LIKE :search OR event.description LIKE :search)', {
     *       search: `%${filters.search}%`
     *     });
     *   }
     * }
     * ```
     */
    protected abstract applyCustomFilters(
        qb: SelectQueryBuilder<TEntity>,
        filters?: TFilters,
    ): Promise<void>;

    /**
     * Aplica el ordenamiento por defecto al query builder.
     *
     * Este método DEBE ser implementado por las clases hijas para definir
     * el ordenamiento que se aplicará cuando no se especifique sortBy en la query.
     *
     * @param qb - QueryBuilder con el alias configurado
     *
     * @example
     * ```typescript
     * protected applyDefaultSorting(qb: SelectQueryBuilder<EventEntity>): void {
     *   qb.orderBy('event.eventDate', 'DESC')
     *     .addOrderBy('event.createdAt', 'DESC');
     * }
     * ```
     */
    protected abstract applyDefaultSorting(
        qb: SelectQueryBuilder<TEntity>,
    ): void;

    /**
     * Aplica ordenamiento al query builder.
     *
     * Si se especifica sortBy en la query, lo usa para ordenar.
     * Soporta campos directos y campos de relaciones con notación de punto.
     * Si no se especifica sortBy, aplica el ordenamiento por defecto.
     *
     * @param qb - QueryBuilder con el alias configurado
     * @param sortBy - Campo por el cual ordenar (opcional)
     * @param sortOrder - Orden ASC o DESC (default: DESC)
     */
    private applyOrdering(
        qb: SelectQueryBuilder<TEntity>,
        sortBy?: string,
        sortOrder: 'ASC' | 'DESC' = 'DESC',
    ): void {
        if (sortBy) {
            // Soporta campos directos y de relaciones (ej: "user.name")
            const orderField = sortBy.includes('.')
                ? sortBy
                : `${this.alias}.${sortBy}`;
            qb.orderBy(orderField, sortOrder);
        } else {
            // Aplicar ordenamiento por defecto
            this.applyDefaultSorting(qb);
        }
    }

    /**
     * Ejecuta la query paginada.
     *
     * @param query - Query que contiene los parámetros de paginación
     * @returns Promise con resultado paginado (items + pagination)
     *
     * @example
     * ```typescript
     * // Uso básico
     * const result = await queryBus.execute(
     *   new FindPaginatedEventsQuery({
     *     page: 1,
     *     limit: 10,
     *     filters: { userId: 'user-123' }
     *   })
     * );
     *
     * // Con ordenamiento personalizado
     * const result = await queryBus.execute(
     *   new FindPaginatedEventsQuery({
     *     page: 2,
     *     limit: 20,
     *     sortBy: 'eventDate',
     *     sortOrder: 'ASC',
     *     filters: { eventType: EventType.WEDDING }
     *   })
     * );
     *
     * // Acceder a resultados
     * console.log(result.items); // Array de entidades
     * console.log(result.pagination.totalItems); // Total de items
     * console.log(result.pagination.totalPages); // Total de páginas
     * ```
     */
    async execute(query: TQuery): Promise<PaginatedResult<TEntity>> {
        const page = query.page ?? 1;
        const limit = query.limit ?? 10;
        const sortOrder = query.sortOrder ?? 'DESC';
        const skip = (page - 1) * limit;

        // Crear query builder
        let qb = this.repository.createQueryBuilder(this.alias);

        // Aplicar filtros personalizados
        await this.applyCustomFilters(qb, query.filters as TFilters);

        // Aplicar ordenamiento
        this.applyOrdering(qb, query.sortBy, sortOrder);

        // Ejecutar consulta paginada
        const [items, totalItems] = await qb.skip(skip).take(limit).getManyAndCount();

        return {
            items,
            pagination: {
                totalItems,
                page,
                pageSize: limit,
                totalPages: Math.ceil(totalItems / limit),
            },
        };
    }
}
