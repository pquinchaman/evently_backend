import { Injectable, Logger } from '@nestjs/common';
import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { NotificationsService } from '../../notifications/notifications.service';
import { OwnershipTransferredDomainEvent } from '../../domain/events/ownership-transferred.domain-event';

@Injectable()
@EventsHandler(OwnershipTransferredDomainEvent)
export class OwnershipTransferredNotificationListener
    implements IEventHandler<OwnershipTransferredDomainEvent>
{
    private readonly logger = new Logger(OwnershipTransferredNotificationListener.name);

    constructor(private readonly notifications: NotificationsService) {}

    async handle(event: OwnershipTransferredDomainEvent): Promise<void> {
        try {
            await this.notifications.sendEventOwnershipTransferred(
                event.newOwnerEmail,
                event.eventTitle,
                event.eventId,
            );
        } catch (err) {
            this.logger.error(
                `Failed to send ownership transferred notification to ${event.newOwnerEmail}`,
                err,
            );
        }
    }
}
