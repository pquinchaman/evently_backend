export interface BulkArchiveEventsCommandPayload {
    ids: string[];
    workspaceId: string;
    actorUserId: string;
    actorLabel: string;
}

export class BulkArchiveEventsCommand {
    constructor(public readonly payload: Readonly<BulkArchiveEventsCommandPayload>) {}
}
