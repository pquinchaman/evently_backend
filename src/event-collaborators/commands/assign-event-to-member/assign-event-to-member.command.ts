export interface AssignEventToMemberPayload {
    eventId: string;
    memberId: string;
    actorUserId: string;
    actorLabel: string;
}

export class AssignEventToMemberCommand {
    constructor(public readonly payload: AssignEventToMemberPayload) {}
}
