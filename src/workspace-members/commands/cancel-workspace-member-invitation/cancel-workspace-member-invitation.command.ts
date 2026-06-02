export interface CancelWorkspaceMemberInvitationCommandPayload {
    workspaceId: string;
    invitationId: string;
    actorId: string;
}

export class CancelWorkspaceMemberInvitationCommand {
    constructor(public readonly payload: Readonly<CancelWorkspaceMemberInvitationCommandPayload>) {}
}
