import { ExecutionContext, Injectable } from '@nestjs/common';
import { SuccessResponseStrategy } from '../../interfaces/success-response-strategy.interface';
import { SuccessResponsePolicy } from '../../interfaces/success-response-policy.interface';
import { ApiSuccessResponse } from '../../interfaces/api-response.interface';

/**
 * Estrategia de respuesta HTTP con envelope (ApiSuccessResponse).
 *
 * Envuelve el resultado del controller en un envelope uniforme con:
 * - success: true
 * - statusCode
 * - message
 * - data
 * - meta (opcional, para paginación)
 * - timestamp
 * - path
 *
 * Esta es la estrategia por defecto y más común para endpoints que devuelven
 * recursos o resultados con representación.
 */
@Injectable()
export class EnvelopeSuccessStrategy implements SuccessResponseStrategy {
    handle(
        context: ExecutionContext,
        result: unknown,
        policy: SuccessResponsePolicy,
    ): ApiSuccessResponse<unknown> {
        const http = context.switchToHttp();
        const request = http.getRequest();
        const response = http.getResponse();

        const normalized = this.normalizeResult(result);

        return {
            success: true,
            statusCode: response.statusCode,
            message: policy.message ?? 'Request processed successfully',
            data: normalized.data,
            meta: normalized.meta,
            timestamp: new Date().toISOString(),
            path: request.originalUrl ?? request.url,
        };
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
