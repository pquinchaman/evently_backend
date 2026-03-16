export interface RefreshTokenCommandPayload {
    refreshToken: string;
}

export class RefreshTokenCommand {
    constructor(
        public readonly payload: Readonly<RefreshTokenCommandPayload>,
    ) {}
}
