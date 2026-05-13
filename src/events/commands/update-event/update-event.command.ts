import { EntityManager } from 'typeorm';
import { EventType } from '../../../domain/enums/event-type.enum';

export interface UpdateEventCommandPayload {
    id: string;
    title?: string;
    eventType?: EventType;
    startsAt?: Date;
    endsAt?: Date | null;
    timeZone?: string;
    locationName?: string;
    locationAddress?: string;
    description?: string;
    rsvpEnabled?: boolean;
    ownerId: string;
    updatedById: string;
}

export class UpdateEventCommand {
    constructor(
        public readonly payload: Readonly<UpdateEventCommandPayload>,
        public readonly entityManager?: EntityManager,
    ) {}
}
