import { SetMetadata } from '@nestjs/common';
import {
    SuccessResponsePolicy,
    SUCCESS_RESPONSE_POLICY_KEY,
} from '../interfaces/success-response-policy.interface';

/**
 * Clave de metadata para el mensaje de éxito (deprecated, usar SUCCESS_RESPONSE_POLICY_KEY)
 * @deprecated Se mantiene por compatibilidad, pero el interceptor ahora usa SUCCESS_RESPONSE_POLICY_KEY
 */
export const SUCCESS_MESSAGE_KEY = 'success_message';

/**
 * Decorador para definir el mensaje de éxito de un endpoint con respuesta envelope.
 * El interceptor global lee esta metadata para personalizar el mensaje.
 *
 * Este decorador aplica la política de respuesta "envelope" que envuelve el resultado
 * en ApiSuccessResponse con data, message, timestamp y path.
 *
 * @param message - Mensaje descriptivo de éxito
 *
 * @example
 * ```ts
 * @Post()
 * @SuccessMessage('Event created successfully')
 * async create(@Body() dto: CreateEventDto) {
 *   return this.commandBus.execute(new CreateEventCommand(dto));
 * }
 * ```
 */
export function SuccessMessage(message: string) {
    const policy: SuccessResponsePolicy = {
        mode: 'envelope',
        message,
    };
    return SetMetadata(SUCCESS_RESPONSE_POLICY_KEY, policy);
}
