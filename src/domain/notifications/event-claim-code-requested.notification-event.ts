export class EventClaimCodeRequestedNotificationEvent {
    constructor(
        public readonly recipientEmail: string,
        public readonly eventTitle: string,
        public readonly code: string,
        public readonly expiresInMinutes: number,
    ) {}
}
