export interface RequestEventClaimCommandPayload {
    eventId: string;
    requesterId: string;
}

export class RequestEventClaimCommand {
    constructor(public readonly payload: Readonly<RequestEventClaimCommandPayload>) {}
}
