import { IQueryHandler } from '@nestjs/cqrs';
import {
    Repository,
    FindOneOptions,
    FindOptionsRelations,
    EntityManager,
} from 'typeorm';
import { resolveRepository } from '../../../utils/repository.utils';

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
 * - Soporte para entidades con soft-delete
 * - Soporte transaccional
 *
 * **Relaciones por defecto (opt-in):**
 * Sobreescribir `defaultRelations()` en la clase hija para cargar relaciones
 * cuando la query no especifica ninguna. Sin override, retorna `undefined`.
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
 * // Sin relaciones por defecto (caso más común)
 * @Injectable()
 * @QueryHandler(FindOneEventQuery)
 * export class FindOneEventHandler extends FindOneEntityHandler<EventEntity, FindOneEventQuery> {
 *   constructor(@InjectRepository(EventEntity) repository: Repository<EventEntity>) {
 *     super(repository);
 *   }
 * }
 *
 * // Con relaciones por defecto (override de defaultRelations)
 * @Injectable()
 * @QueryHandler(FindOneEventQuery)
 * export class FindOneEventHandler extends FindOneEntityHandler<EventEntity, FindOneEventQuery> {
 *   constructor(@InjectRepository(EventEntity) repository: Repository<EventEntity>) {
 *     super(repository);
 *   }
 *
 *   protected override defaultRelations(): FindOptionsRelations<EventEntity> {
 *     return { user: true };
 *   }
 * }
 * ```
 */
export abstract class FindOneEntityHandler<
    TEntity,
    TQuery extends FindOneEntityQueryLike<TEntity>,
> {
    constructor(protected readonly repository: Repository<TEntity>) {}

    /**
     * Construye las opciones completas para la consulta.
     *
     * Combina las opciones de la query con los defaults del handler.
     * Prioridad: Query > defaultRelations() del handler > undefined
     */
    protected defaultRelations(): string[] | FindOptionsRelations<TEntity> | undefined {
        return undefined;
    }

    private buildFindOptions(query: TQuery): FindOneOptions<TEntity> {
        return {
            where: query.where,
            relations: query.relations ?? this.defaultRelations(),
            withDeleted: query.withDeleted ?? false,
        };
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
        const repository = resolveRepository(this.repository, query.entityManager);
        return await repository.findOne(findOptions);
    }
}
