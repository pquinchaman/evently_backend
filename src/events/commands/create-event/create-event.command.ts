import { EntityManager } from 'typeorm';
import { EventType } from '../../../domain/enums/event-type.enum';

export interface CreateEventCommandPayload {
    userId: string;
    title: string;
    eventType: EventType;
    eventDate: Date;
    locationName?: string;
    locationAddress?: string;
    description?: string;
    rsvpEnabled?: boolean;
}

export class CreateEventCommand {
    constructor(
        public readonly payload: Readonly<CreateEventCommandPayload>,
        public readonly entityManager?: EntityManager,
    ) {}
}
