export interface UpdateWorkspaceCommandPayload {
    workspaceId: string;
    actorId: string;
    name?: string;
    contactEmail?: string | null;
}

export class UpdateWorkspaceCommand {
    constructor(public readonly payload: Readonly<UpdateWorkspaceCommandPayload>) {}
}
