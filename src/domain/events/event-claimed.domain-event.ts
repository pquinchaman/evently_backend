export class EventClaimedDomainEvent {
    constructor(
        public readonly eventId: string,
        public readonly eventTitle: string,
        public readonly newOwnerId: string,
        public readonly newOwnerName: string,
        public readonly previousOwnerEmail: string | null,
    ) {}
}
