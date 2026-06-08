export interface DeleteWorkspaceCommandPayload {
    workspaceId: string;
    actorId: string;
}

export class DeleteWorkspaceCommand {
    constructor(public readonly payload: Readonly<DeleteWorkspaceCommandPayload>) {}
}
