import { SetMetadata } from '@nestjs/common';

/**
 * Clave de metadata para el mensaje de éxito
 */
export const SUCCESS_MESSAGE_KEY = 'success_message';

/**
 * Decorador para definir el mensaje de éxito de un endpoint.
 * El interceptor global lee esta metadata para personalizar el mensaje.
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
    return SetMetadata(SUCCESS_MESSAGE_KEY, message);
}
