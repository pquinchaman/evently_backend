/**
 * Exportaciones públicas del módulo shared/cqrs
 *
 * Este barrel exporta todas las clases abstractas base, interfaces y excepciones
 * que pueden ser utilizadas por los feature modules para implementar CQRS.
 */

// ============================================
// Command Handlers
// ============================================
export {
    CreateEntityHandler,
    type CreateEntityCommandLike,
} from './commands/handlers/create-entity.handler';
export {
    UpdateEntityHandler,
    type UpdateEntityCommandLike,
} from './commands/handlers/update-entity.handler';

// ============================================
// Activity Logging (configs, eventos y interfaces opt-in)
// ============================================
export { type CreateActivityConfig } from './activity-logging/create-activity-config';
export { type UpdateActivityConfig } from './activity-logging/update-activity-config';

// ============================================
// Query Handlers
// ============================================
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

export { type ICreateActivityLoggable } from './activity-logging/create-activity-loggable.interface';
export { type IUpdateActivityLoggable } from './activity-logging/update-activity-loggable.interface';

// ============================================
// Exceptions
// ============================================
export { ValidationFailedException } from './exceptions/validation-failed.exception';
