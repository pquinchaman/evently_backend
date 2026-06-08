import { Injectable, Logger } from '@nestjs/common';
import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventCollaboratorEntity } from '../../domain/entities/event-collaborator.entity';
import { EventClaimedDomainEvent } from '../../domain/events/event-claimed.domain-event';

@Injectable()
@EventsHandler(EventClaimedDomainEvent)
export class EventClaimedCollaboratorCleanupListener
    implements IEventHandler<EventClaimedDomainEvent>
{
    private readonly logger = new Logger(EventClaimedCollaboratorCleanupListener.name);

    constructor(
        @InjectRepository(EventCollaboratorEntity)
        private readonly collaboratorRepository: Repository<EventCollaboratorEntity>,
    ) {}

    async handle(event: EventClaimedDomainEvent): Promise<void> {
        try {
            await this.collaboratorRepository
                .createQueryBuilder()
                .softDelete()
                .where('event_id = :eventId AND user_id = :userId', {
                    eventId: event.eventId,
                    userId: event.newOwnerId,
                })
                .execute();
        } catch (err) {
            this.logger.error(
                `Failed to remove collaborator record for new owner ${event.newOwnerId} on event ${event.eventId}`,
                err,
            );
        }
    }
}
