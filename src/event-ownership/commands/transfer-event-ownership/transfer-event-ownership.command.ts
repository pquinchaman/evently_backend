export interface TransferEventOwnershipCommandPayload {
    eventId: string;
    recipientEmail: string;
    actorUserId: string;
    actorWorkspaceId: string;
}

export class TransferEventOwnershipCommand {
    constructor(public readonly payload: Readonly<TransferEventOwnershipCommandPayload>) {}
}
