export interface RejectEventCollaborationCommandPayload {
    token: string;
}

export class RejectEventCollaborationCommand {
    constructor(public readonly payload: Readonly<RejectEventCollaborationCommandPayload>) {}
}
