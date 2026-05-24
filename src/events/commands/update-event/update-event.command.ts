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
    /**
     * Nombre legible del usuario que ejecuta el update.
     * Se denormaliza en `event_activity.actor_label` para sobrevivir
     * a renombres o borrados del usuario.
     */
    actorLabel: string;
}

export class UpdateEventCommand {
    constructor(
        public readonly payload: Readonly<UpdateEventCommandPayload>,
        public readonly entityManager?: EntityManager,
    ) {}
}
