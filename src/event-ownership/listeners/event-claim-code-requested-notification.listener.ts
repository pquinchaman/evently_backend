import { Injectable, Logger } from '@nestjs/common';
import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { NotificationsService } from '../../notifications/notifications.service';
import { EventClaimCodeRequestedNotificationEvent } from '../../domain/notifications/event-claim-code-requested.notification-event';

const EXPIRES_IN_MINUTES = 15;

@Injectable()
@EventsHandler(EventClaimCodeRequestedNotificationEvent)
export class EventClaimCodeRequestedNotificationListener
    implements IEventHandler<EventClaimCodeRequestedNotificationEvent>
{
    private readonly logger = new Logger(EventClaimCodeRequestedNotificationListener.name);

    constructor(private readonly notifications: NotificationsService) {}

    async handle(event: EventClaimCodeRequestedNotificationEvent): Promise<void> {
        try {
            await this.notifications.sendEventClaimVerificationCode(
                event.recipientEmail,
                event.eventTitle,
                event.code,
                EXPIRES_IN_MINUTES,
            );
        } catch (err) {
            this.logger.error(
                `Failed to send claim code to ${event.recipientEmail}`,
                err,
            );
        }
    }
}
