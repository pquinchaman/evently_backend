import { UnprocessableEntityException } from '@nestjs/common';

export class InviteeNotRegisteredException extends UnprocessableEntityException {
    constructor(token: string) {
        super({
            code: 'INVITEE_NOT_REGISTERED',
            message: 'El destinatario de la invitación no tiene cuenta en Evently. Registrate primero.',
            token,
        });
    }
}
