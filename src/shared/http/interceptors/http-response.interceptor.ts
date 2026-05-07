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
import {
    SuccessResponsePolicy,
    SUCCESS_RESPONSE_POLICY_KEY,
} from '../interfaces/success-response-policy.interface';
import { SuccessResponseStrategy } from '../interfaces/success-response-strategy.interface';
import {
    EnvelopeSuccessStrategy,
    NoContentSuccessStrategy,
} from './strategies';

/**
 * Interceptor global para estandarizar respuestas HTTP exitosas.
 *
 * Responsabilidades:
 * - Leer la política de respuesta desde metadata del endpoint
 * - Seleccionar la estrategia correspondiente (envelope o no-content)
 * - Delegar el procesamiento a la estrategia
 * - Aplicar política por defecto (envelope) si no hay metadata
 *
 * ARQUITECTURA:
 * - Usa patrón Strategy para manejar diferentes modos de respuesta
 * - Envelope: envuelve resultado en ApiSuccessResponse con data, message, timestamp, etc.
 * - No Content: responde con 204 sin body para comandos sin representación
 *
 * No contamina CQRS: solo transforma resultados en el borde HTTP.
 */
@Injectable()
export class HttpResponseInterceptor<T>
    implements NestInterceptor<T, ApiSuccessResponse<unknown> | undefined>
{
    private readonly strategies: Map<string, SuccessResponseStrategy>;

    constructor(private readonly reflector: Reflector) {
        // Registro de estrategias por modo
        this.strategies = new Map<string, SuccessResponseStrategy>([
            ['envelope', new EnvelopeSuccessStrategy()],
            ['no-content', new NoContentSuccessStrategy()],
        ]);
    }

    intercept(
        context: ExecutionContext,
        next: CallHandler<T>,
    ): Observable<ApiSuccessResponse<unknown> | undefined> {
        // Leer política desde metadata o usar envelope por defecto
        const policy = this.resolvePolicy(context);

        // Seleccionar estrategia
        const strategy = this.strategies.get(policy.mode);
        if (!strategy) {
            throw new Error(
                `Unknown success response mode: ${policy.mode}. ` +
                    `Available modes: ${Array.from(this.strategies.keys()).join(', ')}`,
            );
        }

        return next.handle().pipe(
            map((result) => {
                return strategy.handle(context, result, policy);
            }),
        );
    }

    /**
     * Resuelve la política de respuesta desde metadata del endpoint.
     * Si no hay metadata, usa envelope como modo por defecto.
     */
    private resolvePolicy(context: ExecutionContext): SuccessResponsePolicy {
        const policy = this.reflector.getAllAndOverride<SuccessResponsePolicy>(
            SUCCESS_RESPONSE_POLICY_KEY,
            [context.getHandler(), context.getClass()],
        );

        // Política por defecto: envelope sin mensaje específico
        if (!policy) {
            return {
                mode: 'envelope',
                message: 'Request processed successfully',
            };
        }

        return policy;
    }
}
