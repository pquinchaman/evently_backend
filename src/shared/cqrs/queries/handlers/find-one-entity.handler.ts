import { IQueryHandler } from '@nestjs/cqrs';
import {
    Repository,
    FindOneOptions,
    FindOptionsRelations,
    EntityManager,
} from 'typeorm';
import { TransactionalQueryHandler } from './transactional-query.handler';

/**
 * Definición de la query de búsqueda única base.
 * Las queries concretas deben extender esta estructura.
 */
export interface FindOneEntityQueryLike<T> {
    where: any;
    relations?: string[] | FindOptionsRelations<T>;
    withDeleted?: boolean;
    entityManager?: EntityManager;
}

/**
 * Handler abstracto base para queries de búsqueda de una entidad.
 *
 * Proporciona funcionalidad estándar para buscar una sola entidad:
 * - Aplica criterios where
 * - Carga relaciones (defaults del handler si no se especifican)
 * - Soporte para entidades con soft-delete
 * - Soporte transaccional
 *
 * **Importante:**
 * - Esta clase es abstracta y NO debe tener @Injectable()
 * - Solo las clases concretas que la extienden llevan @Injectable() y @QueryHandler()
 *
 * @template TEntity - Tipo de la entidad de dominio
 * @template TQuery - Tipo de la query (debe tener where, relations?, withDeleted?, entityManager?)
 *
 * @example
 * ```typescript
 * @Injectable()
 * @QueryHandler(FindOneEventQuery)
 * export class FindOneEventHandler extends FindOneEntityHandler<
 *   EventEntity,
 *   FindOneEventQuery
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
 * }
 * ```
 */
export abstract class FindOneEntityHandler<
    TEntity,
    TQuery extends FindOneEntityQueryLike<TEntity>,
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
     *
     * @example
     * ```typescript
     * protected buildDefaultRelations(): FindOptionsRelations<EventEntity> {
     *   return { user: true, guests: true };
     * }
     * ```
     */
    protected buildDefaultRelations():
        | string[]
        | FindOptionsRelations<TEntity>
        | undefined {
        return undefined;
    }

    /**
     * Construye las opciones completas para la consulta.
     *
     * Combina las opciones de la query con los defaults del handler.
     * Prioridad: Query > Handler defaults
     *
     * @param query - Query que contiene los parámetros de búsqueda
     * @returns Opciones completas para findOne
     */
    private buildFindOptions(query: TQuery): FindOneOptions<TEntity> {
        const options: FindOneOptions<TEntity> = {
            where: query.where,
        };

        // Prioridad: query > handler default
        options.relations = query.relations ?? this.buildDefaultRelations();

        // withDeleted: false por defecto (excluir eliminados)
        options.withDeleted = query.withDeleted ?? false;

        return options;
    }

    /**
     * Ejecuta la query para encontrar una entidad.
     *
     * @param query - Query que contiene los parámetros de búsqueda
     * @returns Promise con la entidad encontrada o null
     *
     * @example
     * ```typescript
     * // Uso básico
     * const event = await queryBus.execute(
     *   new FindOneEventQuery({
     *     where: { id: 'event-123' }
     *   })
     * );
     *
     * // Con relaciones específicas
     * const event = await queryBus.execute(
     *   new FindOneEventQuery({
     *     where: { slug: 'my-event' },
     *     relations: ['user', 'guests']
     *   })
     * );
     *
     * // Con transacción
     * await dataSource.transaction(async (manager) => {
     *   const event = await queryBus.execute(
     *     new FindOneEventQuery(
     *       { where: { id: 'event-123' } },
     *       manager
     *     )
     *   );
     * });
     * ```
     */
    async execute(query: TQuery): Promise<TEntity | null> {
        const findOptions = this.buildFindOptions(query);
        const repository = this.getRepository(query.entityManager);
        return await repository.findOne(findOptions);
    }
}
