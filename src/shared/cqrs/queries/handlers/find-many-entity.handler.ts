import { IQueryHandler } from '@nestjs/cqrs';
import {
    Repository,
    FindManyOptions,
    FindOptionsRelations,
    FindOptionsOrder,
    EntityManager,
} from 'typeorm';
import { TransactionalQueryHandler } from './transactional-query.handler';

/**
 * Definición de la query de búsqueda múltiple base.
 * Las queries concretas deben extender esta estructura.
 */
export interface FindManyEntityQueryLike<T> {
    where: any;
    relations?: string[] | FindOptionsRelations<T>;
    order?: FindOptionsOrder<T>;
    take?: number;
    withDeleted?: boolean;
    entityManager?: EntityManager;
}

/**
 * Handler abstracto base para queries de búsqueda de múltiples entidades.
 *
 * Proporciona funcionalidad estándar para buscar múltiples entidades:
 * - Aplica criterios where
 * - Carga relaciones (defaults del handler si no se especifican)
 * - Aplica ordenamiento (default del handler si no se especifica)
 * - Limita resultados si se especifica take
 * - Soporte para entidades con soft-delete
 * - Soporte transaccional
 *
 * **Importante:**
 * - Esta clase es abstracta y NO debe tener @Injectable()
 * - Solo las clases concretas que la extienden llevan @Injectable() y @QueryHandler()
 *
 * @template TEntity - Tipo de la entidad de dominio
 * @template TQuery - Tipo de la query
 *
 * @example
 * ```typescript
 * @Injectable()
 * @QueryHandler(FindManyEventsQuery)
 * export class FindManyEventsHandler extends FindManyEntityHandler<
 *   EventEntity,
 *   FindManyEventsQuery
 * > {
 *   constructor(
 *     @InjectRepository(EventEntity)
 *     repository: Repository<EventEntity>,
 *   ) {
 *     super(repository);
 *   }
 *
 *   protected buildDefaultRelations(): FindOptionsRelations<EventEntity> {
 *     return { user: true };
 *   }
 *
 *   protected buildDefaultOrder(): FindOptionsOrder<EventEntity> {
 *     return { eventDate: 'DESC' };
 *   }
 * }
 * ```
 */
export abstract class FindManyEntityHandler<
    TEntity,
    TQuery extends FindManyEntityQueryLike<TEntity>,
> extends TransactionalQueryHandler<TEntity>
{
    constructor(repository: Repository<TEntity>) {
        super(repository);
    }

    /**
     * Construye las relaciones por defecto para la consulta.
     *
     * Este método puede ser sobrescrito por las clases hijas para definir
     * relaciones que siempre deben cargarse cuando no se especifican en la query.
     * Por defecto, retorna undefined (sin relaciones).
     *
     * @returns Relaciones por defecto o undefined
     */
    protected buildDefaultRelations():
        | string[]
        | FindOptionsRelations<TEntity>
        | undefined {
        return undefined;
    }

    /**
     * Construye el ordenamiento por defecto para la consulta.
     *
     * Este método puede ser sobrescrito por las clases hijas para definir
     * un ordenamiento que siempre debe aplicarse cuando no se especifica en la query.
     * Por defecto, retorna undefined (sin ordenamiento).
     *
     * @returns Ordenamiento por defecto o undefined
     */
    protected buildDefaultOrder(): FindOptionsOrder<TEntity> | undefined {
        return undefined;
    }

    /**
     * Construye las opciones completas para la consulta.
     *
     * Combina las opciones de la query con los defaults del handler.
     * Prioridad: Query > Handler defaults
     *
     * @param query - Query que contiene los parámetros de búsqueda
     * @returns Opciones completas para find
     */
    private buildFindOptions(query: TQuery): FindManyOptions<TEntity> {
        const options: FindManyOptions<TEntity> = {
            where: query.where,
        };

        // Prioridad: query > handler default
        options.relations = query.relations ?? this.buildDefaultRelations();
        options.order = query.order ?? this.buildDefaultOrder();

        // take: solo si está definido en query
        if (query.take !== undefined) {
            options.take = query.take;
        }

        // withDeleted: false por defecto (excluir eliminados)
        options.withDeleted = query.withDeleted ?? false;

        return options;
    }

    /**
     * Ejecuta la query para encontrar múltiples entidades.
     *
     * @param query - Query que contiene los parámetros de búsqueda
     * @returns Promise con array de entidades encontradas
     *
     * @example
     * ```typescript
     * // Uso básico
     * const events = await queryBus.execute(
     *   new FindManyEventsQuery({
     *     where: { userId: 'user-123' }
     *   })
     * );
     *
     * // Con ordenamiento y límite
     * const events = await queryBus.execute(
     *   new FindManyEventsQuery({
     *     where: { userId: 'user-123' },
     *     order: { eventDate: 'DESC' },
     *     take: 10
     *   })
     * );
     *
     * // Con transacción
     * await dataSource.transaction(async (manager) => {
     *   const events = await queryBus.execute(
     *     new FindManyEventsQuery(
     *       { where: { userId: 'user-123' } },
     *       manager
     *     )
     *   );
     * });
     * ```
     */
    async execute(query: TQuery): Promise<TEntity[]> {
        const findOptions = this.buildFindOptions(query);
        const repository = this.getRepository(query.entityManager);
        return await repository.find(findOptions);
    }
}
