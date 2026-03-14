export interface RegisterUserCommandPayload {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
}

export class RegisterUserCommand {
    constructor(
        public readonly payload: Readonly<RegisterUserCommandPayload>,
    ) {}
}
