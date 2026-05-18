export interface FindGroupGuestsQueryPayload {
    groupId: string;
    ownerId: string;
}

export class FindGroupGuestsQuery {
    constructor(public readonly payload: FindGroupGuestsQueryPayload) {}
}
