export interface RemoveWorkspaceMemberCommandPayload {
    workspaceId: string;
    memberId: string;
    actorId: string;
}

export class RemoveWorkspaceMemberCommand {
    constructor(public readonly payload: Readonly<RemoveWorkspaceMemberCommandPayload>) {}
}
