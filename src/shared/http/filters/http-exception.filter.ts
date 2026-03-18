import {
    ArgumentsHost,
    Catch,
    ExceptionFilter,
    HttpException,
    HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';
import {
    ApiErrorDetail,
    ApiErrorResponse,
} from '../interfaces/api-response.interface';

/**
 * Exception filter global para estandarizar respuestas HTTP de error.
 *
 * Responsabilidades:
 * - Capturar cualquier excepción (HttpException o errores inesperados)
 * - Extraer statusCode, mensaje y detalles de forma uniforme
 * - Normalizar errores de validación para que sigan el contrato ApiErrorResponse
 * - Agregar timestamp y path a todas las respuestas de error
 *
 * No contamina CQRS: solo adapta excepciones al contrato HTTP.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
    catch(exception: unknown, host: ArgumentsHost): void {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse<Response>();
        const request = ctx.getRequest<Request>();

        const statusCode = this.getStatusCode(exception);
        const payload = this.extractErrorPayload(exception);

        const body: ApiErrorResponse = {
            success: false,
            statusCode,
            message: payload.message,
            errors: payload.errors,
            timestamp: new Date().toISOString(),
            path: request.originalUrl ?? request.url,
        };

        response.status(statusCode).json(body);
    }

    /**
     * Extrae el statusCode de la excepción
     */
    private getStatusCode(exception: unknown): number {
        if (exception instanceof HttpException) {
            return exception.getStatus();
        }

        return HttpStatus.INTERNAL_SERVER_ERROR;
    }

    /**
     * Extrae mensaje y errores específicos de la excepción.
     * Maneja casos comunes:
     * - HttpException con string
     * - HttpException con objeto (ej: ValidationPipe)
     * - Errores inesperados
     */
    private extractErrorPayload(exception: unknown): {
        message: string;
        errors?: ApiErrorDetail[];
    } {
        if (exception instanceof HttpException) {
            const response = exception.getResponse();

            // Caso 1: mensaje string simple
            if (typeof response === 'string') {
                return { message: response };
            }

            // Caso 2: objeto con estructura (validaciones, negocio)
            if (response && typeof response === 'object') {
                const value = response as Record<string, unknown>;

                const message =
                    typeof value.message === 'string'
                        ? value.message
                        : Array.isArray(value.message)
                        ? value.message.join(', ')
                        : 'Request failed';

                // Si tiene campo 'errors', usarlo como lista de detalles
                const errors = Array.isArray(value.errors)
                    ? (value.errors as ApiErrorDetail[])
                    : undefined;

                return { message, errors };
            }

            return { message: exception.message };
        }

        // Caso 3: error inesperado
        return {
            message: 'Internal server error',
        };
    }
}
