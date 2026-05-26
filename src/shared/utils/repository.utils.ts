import { EntityManager, Repository } from 'typeorm';

export function resolveRepository<TEntity>(
    repository: Repository<TEntity>,
    entityManager?: EntityManager,
): Repository<TEntity> {
    return entityManager
        ? entityManager.getRepository<TEntity>(repository.target as any)
        : repository;
}
