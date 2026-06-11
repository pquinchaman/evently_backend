export interface BulkDeleteInvitationGroupsCommandPayload {
    eventId: string;
    ids: string[];
    workspaceId: string;
    actorUserId: string;
}

export class BulkDeleteInvitationGroupsCommand {
    constructor(public readonly payload: Readonly<BulkDeleteInvitationGroupsCommandPayload>) {}
}
