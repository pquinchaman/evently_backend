export interface RejectWorkspaceInvitationCommandPayload {
    token: string;
}

export class RejectWorkspaceInvitationCommand {
    constructor(public readonly payload: Readonly<RejectWorkspaceInvitationCommandPayload>) {}
}
