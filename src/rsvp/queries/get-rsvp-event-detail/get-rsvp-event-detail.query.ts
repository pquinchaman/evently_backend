export class GetRsvpEventDetailQuery {
    constructor(
        public readonly eventId: string,
        public readonly workspaceId: string,
        public readonly userId: string,
    ) {}
}
