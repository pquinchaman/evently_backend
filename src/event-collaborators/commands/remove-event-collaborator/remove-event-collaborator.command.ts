export interface RemoveEventCollaboratorCommandPayload {
    collaboratorId: string;
    actorUserId: string;
    actorWorkspaceId: string;
}

export class RemoveEventCollaboratorCommand {
    constructor(public readonly payload: Readonly<RemoveEventCollaboratorCommandPayload>) {}
}
