import { EntityManager } from 'typeorm';
import { EventType } from '../../../domain/enums/event-type.enum';

export interface CreateEventCommandPayload {
    title: string;
    eventType: EventType;
    startsAt: Date;
    endsAt: Date | null;
    timeZone: string;
    locationName?: string;
    locationAddress?: string;
    description?: string;
    rsvpEnabled?: boolean;
    ownerId: string;
    /**
     * Nombre legible del usuario que crea el evento.
     * Se denormaliza en `event_activity.actor_label`.
     */
    actorLabel: string;
}

export class CreateEventCommand {
    constructor(
        public readonly payload: Readonly<CreateEventCommandPayload>,
        public readonly entityManager?: EntityManager,
    ) {}
}
