import { Repository, DeepPartial, EntityManager } from 'typeorm';
import { resolveRepository } from '../../../utils/repository.utils';

export interface UpdateEntityCommandLike<TPayload> {
    payload: TPayload;
    entityManager?: EntityManager;
}

/**
 * Handler abstracto base para comandos de actualización de entidades.
 *
 * Define el esqueleto del flujo de actualización y delega los detalles a las subclases
 * mediante métodos abstractos y hooks sobreescribibles.
 *
 * Flujo:
 * 1. findEntity               — buscar la entidad existente
 * 2. [hook] beforeUpdate   — validaciones de negocio antes de actualizar
 * 3. snapshot (before)
 * 4. resolveUpdateContext     — datos derivados o calculados
 * 5. buildEntityData          — mapeo payload → cambios
 * 6. apply + save
 * 7. [hook] afterUpdate         — side effects post-persistencia
 *
 * Los hooks `beforeUpdate` y `afterUpdate` son no-ops por defecto. Las
 * subclases los sobreescriben según necesidad y declaran esas
 * responsabilidades vía interfaces (`implements IUpdateActivityLoggable`, etc.).
 */
export abstract class UpdateEntityHandler<
    TEntity extends object,
    TPayload,
    TCommand extends UpdateEntityCommandLike<TPayload>,
    TUpdateContext = Record<string, never>,
> {
    constructor(protected readonly repository: Repository<TEntity>) {}

    protected hasChanged<T>(nextValue: T | undefined, currentValue: T): boolean {
        return nextValue !== undefined && nextValue !== currentValue;
    }

    protected hasDateChanged(
        nextValue: Date | undefined,
        currentValue: Date | undefined,
    ): boolean {
        if (nextValue === undefined) return false;
        if (currentValue === undefined) return true;
        return nextValue.getTime() !== currentValue.getTime();
    }

    protected abstract findEntity(
        payload: TPayload,
        entityManager?: EntityManager,
    ): Promise<TEntity>;

    protected async resolveUpdateContext(
        _existingEntity: TEntity,
        _payload: TPayload,
        _entityManager?: EntityManager,
    ): Promise<TUpdateContext> {
        return {} as TUpdateContext;
    }

    protected abstract buildEntityData(
        existingEntity: TEntity,
        payload: TPayload,
        context: TUpdateContext,
    ): Promise<DeepPartial<TEntity>>;

    protected async beforeUpdate(
        _existingEntity: TEntity,
        _payload: TPayload,
        _entityManager?: EntityManager,
    ): Promise<void> {}

    protected async afterUpdate(
        _before: TEntity,
        _saved: TEntity,
        _payload: TPayload,
        _context: TUpdateContext,
        _entityManager?: EntityManager,
    ): Promise<void> {}

    async execute(command: TCommand): Promise<TEntity> {
        const { payload, entityManager } = command;
        const repository = resolveRepository(this.repository, entityManager);

        const existingEntity = await this.findEntity(payload, entityManager);

        await this.beforeUpdate(existingEntity, payload, entityManager);

        const before = { ...existingEntity } as TEntity;

        const updateContext = await this.resolveUpdateContext(
            existingEntity,
            payload,
            entityManager,
        );

        const updateData = await this.buildEntityData(existingEntity, payload, updateContext);
        Object.assign(existingEntity, updateData);
        const saved = await repository.save(existingEntity);

        await this.afterUpdate(before, saved, payload, updateContext, entityManager);

        return saved;
    }
}
