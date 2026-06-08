export class CollaboratorInvitedNotificationEvent {
    constructor(
        public readonly recipientEmail: string,
        public readonly eventTitle: string,
        public readonly inviterName: string,
        public readonly acceptToken: string,
    ) {}
}
