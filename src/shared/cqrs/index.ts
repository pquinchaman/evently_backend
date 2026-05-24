/**
 * Exportaciones públicas del módulo shared/cqrs
 *
 * Este barrel exporta todas las clases abstractas base, interfaces y excepciones
 * que pueden ser utilizadas por los feature modules para implementar CQRS.
 */

// ============================================
// Command Handlers
// ============================================
export { TransactionalCommandHandler } from './commands/handlers/transactional-command.handler';
export {
    CreateEntityHandler,
    type CreateEntityCommandLike,
} from './commands/handlers/create-entity.handler';
export {
    UpdateEntityHandler,
    type UpdateEntityCommandLike,
} from './commands/handlers/update-entity.handler';

// ============================================
// Activity declarations (opt-in, retornadas por declareActivity())
// ============================================
export { type UpdateEventActivityDeclaration } from './activity/update-event-activity-declaration';
export { type CreateEventActivityDeclaration } from './activity/create-event-activity-declaration';

// ============================================
// Domain Events publicados por los handlers base
// ============================================
export { EntityCreatedEvent } from './activity/entity-created.event';
export { EntityUpdatedEvent } from './activity/entity-updated.event';

// ============================================
// Query Handlers
// ============================================
export { TransactionalQueryHandler } from './queries/handlers/transactional-query.handler';
export {
    FindOneEntityHandler,
    type FindOneEntityQueryLike,
} from './queries/handlers/find-one-entity.handler';
export {
    FindManyEntityHandler,
    type FindManyEntityQueryLike,
} from './queries/handlers/find-many-entity.handler';
export {
    FindPaginatedEntityHandler,
    type FindPaginatedEntityQueryLike,
} from './queries/handlers/find-paginated-entity.handler';

// ============================================
// Pagination (re-exported from shared/pagination)
// ============================================
export {
    type PaginatedResult,
    type PaginationInfo,
} from '../pagination';

// ============================================
// Exceptions
// ============================================
export { ValidationFailedException } from './exceptions/validation-failed.exception';
