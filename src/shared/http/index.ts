/**
 * Módulo compartido para estandarización de respuestas HTTP.
 *
 * Contiene:
 * - Interfaces del envelope de éxito y error
 * - Interfaces de políticas de respuesta y estrategias
 * - Interceptor global para respuestas exitosas con patrón Strategy
 * - Exception filter global para errores
 * - Decoradores para mensajes de éxito y respuestas no-content
 * - Utilidades para formateo de errores de validación
 *
 * ARQUITECTURA:
 * - Usa patrón Strategy para manejar diferentes modos de respuesta HTTP
 * - Soporta envelope (con data/message/timestamp) y no-content (204)
 * - No contamina CQRS: toda la lógica vive en el borde HTTP
 */

// Interfaces
export * from './interfaces/api-response.interface';
export * from './interfaces/success-response-policy.interface';
export * from './interfaces/success-response-strategy.interface';

// Decoradores
export * from './decorators/success-message.decorator';
export * from './decorators/no-content-success.decorator';

// Interceptors
export * from './interceptors/http-response.interceptor';

// Filters
export * from './filters/http-exception.filter';

// Utils
export * from './utils/flatten-validation-errors.util';

// Serializers
export * from './serializers';

// Shared request/response DTOs
export * from './requests/bulk-ids.request.dto';
export * from './responses/bulk-operation-result.response.dto';
