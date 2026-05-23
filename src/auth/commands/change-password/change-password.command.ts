import { EntityManager } from 'typeorm';

export interface ChangePasswordCommandPayload {
    userId: string;
    currentPassword: string;
    newPassword: string;
}

export class ChangePasswordCommand {
    constructor(
        public readonly payload: Readonly<ChangePasswordCommandPayload>,
        public readonly entityManager?: EntityManager,
    ) {}
}
