import { Injectable, Logger } from '@nestjs/common';
import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { NotificationsService } from '../../notifications/notifications.service';
import { EventClaimedDomainEvent } from '../../domain/events/event-claimed.domain-event';

@Injectable()
@EventsHandler(EventClaimedDomainEvent)
export class EventClaimedPreviousOwnerNotificationListener
    implements IEventHandler<EventClaimedDomainEvent>
{
    private readonly logger = new Logger(EventClaimedPreviousOwnerNotificationListener.name);

    constructor(private readonly notifications: NotificationsService) {}

    async handle(event: EventClaimedDomainEvent): Promise<void> {
        if (!event.previousOwnerEmail) return;

        try {
            await this.notifications.sendEventClaimedPreviousOwner(
                event.previousOwnerEmail,
                event.eventTitle,
                event.newOwnerName,
            );
        } catch (err) {
            this.logger.error(
                `Failed to send event claimed notification to previous owner ${event.previousOwnerEmail}`,
                err,
            );
        }
    }
}
