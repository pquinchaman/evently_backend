export interface TransferEventOwnershipCommandPayload {
    eventId: string;
    newOwnerId: string;
    actorUserId: string;
    actorWorkspaceId: string;
}

export class TransferEventOwnershipCommand {
    constructor(public readonly payload: Readonly<TransferEventOwnershipCommandPayload>) {}
}
