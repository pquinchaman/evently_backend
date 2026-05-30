import { Injectable, Logger } from '@nestjs/common';
import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { WorkspaceMemberInvitedNotificationEvent } from '../../domain/notifications/workspace-member-invited.notification-event';
import { NotificationsService } from '../../notifications/notifications.service';

@Injectable()
@EventsHandler(WorkspaceMemberInvitedNotificationEvent)
export class WorkspaceMemberInvitedNotificationListener
    implements IEventHandler<WorkspaceMemberInvitedNotificationEvent>
{
    private readonly logger = new Logger(WorkspaceMemberInvitedNotificationListener.name);

    constructor(private readonly notifications: NotificationsService) {}

    async handle(event: WorkspaceMemberInvitedNotificationEvent): Promise<void> {
        try {
            await this.notifications.sendWorkspaceMemberInvitation(
                event.recipientEmail,
                event.workspaceName,
                event.inviterName,
                event.acceptToken,
            );
        } catch (err) {
            this.logger.error(
                JSON.stringify({
                    event: 'workspace_member_invitation_email_failed',
                    recipientEmail: event.recipientEmail,
                    error: err instanceof Error ? err.message : String(err),
                }),
                err instanceof Error ? err.stack : undefined,
            );
        }
    }
}
