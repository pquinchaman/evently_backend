export class OwnershipTransferredDomainEvent {
    constructor(
        public readonly eventId: string,
        public readonly eventTitle: string,
        public readonly newOwnerId: string,
        public readonly newOwnerEmail: string,
        public readonly newOwnerName: string,
    ) {}
}
