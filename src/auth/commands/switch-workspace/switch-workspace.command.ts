export interface SwitchWorkspaceCommandPayload {
    actorId: string;
    actorEmail: string;
    actorFullName: string;
    currentSessionId: string;
    targetWorkspaceId: string;
}

export class SwitchWorkspaceCommand {
    constructor(public readonly payload: Readonly<SwitchWorkspaceCommandPayload>) {}
}
