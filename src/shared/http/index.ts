/**
 * Módulo compartido para estandarización de respuestas HTTP.
 *
 * Contiene:
 * - Interfaces del envelope de éxito y error
 * - Interceptor global para respuestas exitosas
 * - Exception filter global para errores
 * - Decorador para mensajes de éxito
 * - Utilidades para formateo de errores de validación
 *
 * No contamina CQRS: toda la lógica vive en el borde HTTP.
 */

// Interfaces
export * from './interfaces/api-response.interface';

// Decoradores
export * from './decorators/success-message.decorator';

// Interceptors
export * from './interceptors/http-response.interceptor';

// Filters
export * from './filters/http-exception.filter';

// Utils
export * from './utils/flatten-validation-errors.util';

// Serializers
export * from './serializers';
