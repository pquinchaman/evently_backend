export interface ResendEventCollaboratorInvitationCommandPayload {
    eventId: string;
    invitationId: string;
    actorUserId: string;
    actorLabel: string;
}

export class ResendEventCollaboratorInvitationCommand {
    constructor(public readonly payload: Readonly<ResendEventCollaboratorInvitationCommandPayload>) {}
}
