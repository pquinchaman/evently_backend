export interface PromoteGuestToContactCommandPayload {
    guestId: string;
    ownerId: string;
}

export class PromoteGuestToContactCommand {
    constructor(
        public readonly payload: Readonly<PromoteGuestToContactCommandPayload>,
    ) {}
}
