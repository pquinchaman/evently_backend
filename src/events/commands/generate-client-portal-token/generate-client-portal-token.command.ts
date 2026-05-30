export interface GenerateClientPortalTokenPayload {
    eventId: string;
    actorUserId: string;
}

export class GenerateClientPortalTokenCommand {
    constructor(public readonly payload: GenerateClientPortalTokenPayload) {}
}
