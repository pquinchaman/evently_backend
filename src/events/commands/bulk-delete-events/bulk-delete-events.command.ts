export interface BulkDeleteEventsCommandPayload {
    ids: string[];
    workspaceId: string;
    actorUserId: string;
}

export class BulkDeleteEventsCommand {
    constructor(public readonly payload: Readonly<BulkDeleteEventsCommandPayload>) {}
}
