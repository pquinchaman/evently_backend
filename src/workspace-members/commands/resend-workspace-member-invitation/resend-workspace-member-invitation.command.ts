export interface ResendWorkspaceMemberInvitationCommandPayload {
    workspaceId: string;
    invitationId: string;
    actorId: string;
    actorLabel: string;
}

export class ResendWorkspaceMemberInvitationCommand {
    constructor(public readonly payload: Readonly<ResendWorkspaceMemberInvitationCommandPayload>) {}
}
