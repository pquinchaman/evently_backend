export interface AcceptWorkspaceInvitationCommandPayload {
    token: string;
}

export class AcceptWorkspaceInvitationCommand {
    constructor(public readonly payload: Readonly<AcceptWorkspaceInvitationCommandPayload>) {}
}
