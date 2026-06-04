export interface MoveEventToWorkspaceCommandPayload {
    eventId: string;
    targetWorkspaceId: string;
    actorUserId: string;
    actorWorkspaceId: string;
}

export class MoveEventToWorkspaceCommand {
    constructor(public readonly payload: Readonly<MoveEventToWorkspaceCommandPayload>) {}
}
