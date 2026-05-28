export interface FindGroupGuestsQueryPayload {
    groupId: string;
    workspaceId: string;
}

export class FindGroupGuestsQuery {
    constructor(public readonly payload: FindGroupGuestsQueryPayload) {}
}
