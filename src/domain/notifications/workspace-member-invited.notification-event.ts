export class WorkspaceMemberInvitedNotificationEvent {
    constructor(
        public readonly recipientEmail: string,
        public readonly workspaceName: string,
        public readonly inviterName: string,
        public readonly acceptToken: string,
    ) {}
}
