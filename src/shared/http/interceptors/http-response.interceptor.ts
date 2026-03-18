import {
    CallHandler,
    ExecutionContext,
    Injectable,
    NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiSuccessResponse } from '../interfaces/api-response.interface';
import { SUCCESS_MESSAGE_KEY } from '../decorators/success-message.decorator';

/**
 * Interceptor global para estandarizar respuestas HTTP exitosas.
 *
 * Responsabilidades:
 * - Envolver cualquier resultado del controller en un envelope uniforme
 * - Leer el mensaje de éxito desde metadata del endpoint
 * - Traducir paginación interna (items/pagination) a formato HTTP (data/meta)
 * - Agregar timestamp y path a todas las respuestas
 *
 * No contamina CQRS: solo transforma resultados en el borde HTTP.
 */
@Injectable()
export class HttpResponseInterceptor<T>
    implements NestInterceptor<T, ApiSuccessResponse<unknown>>
{
    constructor(private readonly reflector: Reflector) {}

    intercept(
        context: ExecutionContext,
        next: CallHandler<T>,
    ): Observable<ApiSuccessResponse<unknown>> {
        const http = context.switchToHttp();
        const request = http.getRequest();
        const response = http.getResponse();

        // Leer mensaje desde metadata del endpoint o usar uno por defecto
        const message =
            this.reflector.getAllAndOverride<string>(SUCCESS_MESSAGE_KEY, [
                context.getHandler(),
                context.getClass(),
            ]) ?? 'Request processed successfully';

        return next.handle().pipe(
            map((result) => {
                const normalized = this.normalizeResult(result);

                return {
                    success: true,
                    statusCode: response.statusCode,
                    message,
                    data: normalized.data,
                    meta: normalized.meta,
                    timestamp: new Date().toISOString(),
                    path: request.originalUrl ?? request.url,
                };
            }),
        );
    }

    /**
     * Normaliza el resultado del controller.
     * Si es una respuesta paginada interna (items/pagination),
     * la traduce a formato HTTP (data/meta).
     */
    private normalizeResult(result: unknown): {
        data: unknown;
        meta?: Record<string, unknown>;
    } {
        // Detectar si es un PaginatedResult interno
        if (
            result &&
            typeof result === 'object' &&
            'items' in (result as Record<string, unknown>) &&
            'pagination' in (result as Record<string, unknown>)
        ) {
            const paginated = result as {
                items: unknown[];
                pagination: {
                    totalItems: number;
                    page: number;
                    pageSize: number;
                    totalPages: number;
                };
            };

            // Traducir a formato REST estándar
            return {
                data: paginated.items,
                meta: {
                    total: paginated.pagination.totalItems,
                    page: paginated.pagination.page,
                    limit: paginated.pagination.pageSize,
                    totalPages: paginated.pagination.totalPages,
                },
            };
        }

        // Respuesta simple: DTO plano como data
        return { data: result };
    }
}
