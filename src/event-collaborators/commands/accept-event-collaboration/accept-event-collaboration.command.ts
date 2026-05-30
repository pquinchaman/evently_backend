export interface AcceptEventCollaborationCommandPayload {
    token: string;
}

export class AcceptEventCollaborationCommand {
    constructor(public readonly payload: Readonly<AcceptEventCollaborationCommandPayload>) {}
}
