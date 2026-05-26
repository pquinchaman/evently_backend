import { Repository, DeepPartial, EntityManager } from 'typeorm';
import { resolveRepository } from '../../../utils/repository.utils';

export interface CreateEntityCommandLike<TPayload> {
    payload: TPayload;
    entityManager?: EntityManager;
}

/**
 * Handler abstracto base para comandos de creación de entidades.
 *
 * Define el esqueleto del flujo de creación y delega los detalles a las subclases
 * mediante métodos abstractos y hooks sobreescribibles.
 *
 * Flujo:
 * 1. [hook] beforeCreate  — validaciones de negocio antes de crear
 * 2. resolveCreationContext  — datos derivados o calculados
 * 3. buildEntityData         — mapeo payload → entidad
 * 4. create + save
 * 5. [hook] afterCreate        — side effects post-persistencia
 *
 * Los hooks `beforeCreate` y `afterCreate` son no-ops por defecto. Las
 * subclases los sobreescriben según necesidad y declaran esas
 * responsabilidades vía interfaces (`implements ICreateActivityLoggable`, etc.).
 */
export abstract class CreateEntityHandler<
    TEntity extends object,
    TPayload,
    TCommand extends CreateEntityCommandLike<TPayload>,
    TCreationContext = Record<string, never>,
> {
    constructor(protected readonly repository: Repository<TEntity>) {}

    protected async resolveCreationContext(
        _payload: TPayload,
        _entityManager?: EntityManager,
    ): Promise<TCreationContext> {
        return {} as TCreationContext;
    }

    protected abstract buildEntityData(
        payload: TPayload,
        context: TCreationContext,
    ): Promise<DeepPartial<TEntity>>;

    protected async beforeCreate(
        _payload: TPayload,
        _entityManager?: EntityManager,
    ): Promise<void> {}

    protected async afterCreate(
        _saved: TEntity,
        _payload: TPayload,
        _context: TCreationContext,
        _entityManager?: EntityManager,
    ): Promise<void> {}

    async execute(command: TCommand): Promise<TEntity> {
        const { payload, entityManager } = command;
        const repository = resolveRepository(this.repository, entityManager);

        await this.beforeCreate(payload, entityManager);

        const creationContext = await this.resolveCreationContext(payload, entityManager);

        const entityData = await this.buildEntityData(payload, creationContext);
        const entity = repository.create(entityData);
        const saved = await repository.save(entity);

        await this.afterCreate(saved, payload, creationContext, entityManager);

        return saved;
    }
}
