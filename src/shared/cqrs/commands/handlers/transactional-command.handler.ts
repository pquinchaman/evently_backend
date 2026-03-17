import { Repository, EntityManager } from 'typeorm';

/**
 * Handler base abstracto que proporciona soporte transaccional
 * para operaciones de comando.
 *
 * Maneja la selección del repositorio correcto según si existe
 * una transacción activa o no.
 *
 * @template TEntity - Tipo de la entidad de dominio
 */
export abstract class TransactionalCommandHandler<TEntity> {
    constructor(protected readonly repository: Repository<TEntity>) {}

    /**
     * Obtiene el repositorio correcto según si hay una transacción activa.
     *
     * Si se proporciona un EntityManager (transacción activa), devuelve
     * el repositorio de esa transacción. De lo contrario, devuelve el
     * repositorio inyectado normalmente.
     *
     * @param entityManager - EntityManager opcional de la transacción activa
     * @returns Repository<TEntity> - Repositorio a usar para las operaciones
     */
    protected getRepository(entityManager?: EntityManager): Repository<TEntity> {
        if (entityManager) {
            return entityManager.getRepository<TEntity>(
                this.repository.target as any,
            );
        }
        return this.repository;
    }
}
