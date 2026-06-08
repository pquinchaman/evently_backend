export interface FindGroupGuestsQueryPayload {
    groupId: string;
    userId: string;
    workspaceId: string;
}

export class FindGroupGuestsQuery {
    constructor(public readonly payload: FindGroupGuestsQueryPayload) {}
}
