import { ExecutionContext } from '@nestjs/common';
import { SuccessResponsePolicy } from './success-response-policy.interface';
import { ApiSuccessResponse } from './api-response.interface';

/**
 * Interfaz para estrategias de respuesta HTTP exitosa.
 *
 * Cada modo de respuesta (envelope, no-content, etc.) implementa esta interfaz
 * para definir cómo debe procesarse y serializarse el resultado del controller.
 *
 * El interceptor global selecciona la estrategia según la política declarada
 * en metadata y delega el procesamiento.
 */
export interface SuccessResponseStrategy {
    /**
     * Procesa y serializa el resultado del controller según la estrategia.
     *
     * @param context - Contexto de ejecución de NestJS
     * @param result - Resultado devuelto por el controller
     * @param policy - Política de respuesta declarada en metadata
     * @returns Respuesta HTTP final (envelope o undefined para 204)
     */
    handle(
        context: ExecutionContext,
        result: unknown,
        policy: SuccessResponsePolicy,
    ): ApiSuccessResponse<unknown> | undefined;
}
