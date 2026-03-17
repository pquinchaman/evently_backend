import { BadRequestException } from '@nestjs/common';

/**
 * Excepción que se lanza cuando una validación de negocio falla
 * en un command o query handler.
 *
 * Usar esta excepción en lugar de Error genérico para mejor control
 * de errores y respuestas HTTP claras.
 */
export class ValidationFailedException extends BadRequestException {
    constructor(message: string) {
        super(message);
        this.name = 'ValidationFailedException';
    }
}
