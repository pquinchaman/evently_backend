import { applyDecorators, HttpCode, HttpStatus } from '@nestjs/common';
import { SetMetadata } from '@nestjs/common';
import {
    SuccessResponsePolicy,
    SUCCESS_RESPONSE_POLICY_KEY,
} from '../interfaces/success-response-policy.interface';

/**
 * Decorador para endpoints que ejecutan comandos sin devolver representación.
 *
 * Aplica la política de respuesta "no-content" que resulta en:
 * - Status HTTP 204 No Content
 * - Sin body en la respuesta
 * - Sin envelope (no se envuelve en ApiSuccessResponse)
 *
 * CUÁNDO USAR:
 * - Comandos de actualización donde el frontend navega tras guardar
 * - Comandos de eliminación (DELETE)
 * - Acciones de toggle o cambio de estado sin necesidad de refrescar recurso
 *
 * CUÁNDO NO USAR:
 * - Cuando necesitas devolver el recurso actualizado
 * - Cuando el frontend se queda en la misma pantalla mostrando datos actualizados
 * - Para creación de recursos (usa 201 Created con envelope)
 *
 * @example
 * ```ts
 * @Patch(':id')
 * @NoContentSuccess()
 * async update(
 *   @Param('id') id: string,
 *   @Body() dto: UpdateEventDto
 * ): Promise<void> {
 *   await this.commandBus.execute(new UpdateEventCommand({ id, ...dto }));
 * }
 * ```
 */
export function NoContentSuccess() {
    const policy: SuccessResponsePolicy = {
        mode: 'no-content',
    };

    return applyDecorators(
        HttpCode(HttpStatus.NO_CONTENT),
        SetMetadata(SUCCESS_RESPONSE_POLICY_KEY, policy),
    );
}
