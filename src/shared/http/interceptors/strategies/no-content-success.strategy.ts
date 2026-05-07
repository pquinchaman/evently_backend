import {
    ExecutionContext,
    Injectable,
    InternalServerErrorException,
} from '@nestjs/common';
import { SuccessResponseStrategy } from '../../interfaces/success-response-strategy.interface';
import { SuccessResponsePolicy } from '../../interfaces/success-response-policy.interface';

/**
 * Estrategia de respuesta HTTP 204 No Content.
 *
 * Procesa comandos que no devuelven representación del recurso:
 * - Valida que el status sea 204
 * - Valida que el controller no haya devuelto payload útil
 * - Retorna undefined para indicar que no debe haber body
 *
 * Esta estrategia es ideal para comandos de actualización, eliminación o
 * acciones donde el frontend navega tras ejecutar la operación y no necesita
 * el recurso actualizado en la misma respuesta.
 *
 * VALIDACIONES:
 * - Si el status no es 204, lanza error de configuración
 * - Si el controller devolvió algo distinto de void/undefined/null, lanza error
 */
@Injectable()
export class NoContentSuccessStrategy implements SuccessResponseStrategy {
    handle(
        context: ExecutionContext,
        result: unknown,
        policy: SuccessResponsePolicy,
    ): undefined {
        const http = context.switchToHttp();
        const response = http.getResponse();

        // Validación: el status debe ser 204 No Content
        if (response.statusCode !== 204) {
            throw new InternalServerErrorException(
                `Invalid configuration: NoContentSuccess policy requires status 204, but got ${response.statusCode}. ` +
                    `Check that the endpoint uses @NoContentSuccess() decorator correctly.`,
            );
        }

        // Validación: el controller no debe devolver payload útil
        if (result !== undefined && result !== null) {
            throw new InternalServerErrorException(
                `Invalid configuration: NoContentSuccess policy expects no payload, but controller returned data. ` +
                    `Controllers with @NoContentSuccess() must return Promise<void> and not return any value.`,
            );
        }

        // Respuesta exitosa sin body
        return undefined;
    }
}
