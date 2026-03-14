export interface LoginCommandPayload {
    email: string;
    password: string;
}

export class LoginCommand {
    constructor(
        public readonly payload: Readonly<LoginCommandPayload>,
    ) {}
}
