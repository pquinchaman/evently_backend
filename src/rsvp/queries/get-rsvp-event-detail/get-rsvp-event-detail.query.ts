export class GetRsvpEventDetailQuery {
    constructor(
        public readonly eventId: string,
        public readonly ownerId: string,
    ) {}
}
