export interface GenerateEventShareLinkPayload {
    eventId: string;
    actorUserId: string;
    organizerMessage?: string | null;
}

export class GenerateEventShareLinkCommand {
    constructor(public readonly payload: GenerateEventShareLinkPayload) {}
}
