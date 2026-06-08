import { Injectable, Logger } from '@nestjs/common';
import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { CollaboratorInvitedNotificationEvent } from '../../domain/notifications/collaborator-invited.notification-event';
import { NotificationsService } from '../../notifications/notifications.service';

@Injectable()
@EventsHandler(CollaboratorInvitedNotificationEvent)
export class CollaboratorInvitedNotificationListener
    implements IEventHandler<CollaboratorInvitedNotificationEvent>
{
    private readonly logger = new Logger(CollaboratorInvitedNotificationListener.name);

    constructor(private readonly notifications: NotificationsService) {}

    async handle(event: CollaboratorInvitedNotificationEvent): Promise<void> {
        try {
            await this.notifications.sendEventCollaboratorInvitation(
                event.recipientEmail,
                event.eventTitle,
                event.inviterName,
                event.acceptToken,
            );
        } catch (err) {
            this.logger.error(
                JSON.stringify({
                    event: 'collaborator_invitation_email_failed',
                    recipientEmail: event.recipientEmail,
                    error: err instanceof Error ? err.message : String(err),
                }),
                err instanceof Error ? err.stack : undefined,
            );
        }
    }
}
