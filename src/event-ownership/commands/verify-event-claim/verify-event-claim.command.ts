export interface VerifyEventClaimCommandPayload {
    eventId: string;
    code: string;
    requesterId: string;
}

export class VerifyEventClaimCommand {
    constructor(public readonly payload: Readonly<VerifyEventClaimCommandPayload>) {}
}
