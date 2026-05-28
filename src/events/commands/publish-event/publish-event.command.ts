import { EntityManager } from 'typeorm';

export interface PublishEventCommandPayload {
    id: string;
    workspaceId: string;
    actorUserId: string;
    /**
     * Nombre legible del usuario que publica el evento.
     * Se denormaliza en `event_activity.actor_label`.
     */
    actorLabel: string;
}

export class PublishEventCommand {
    constructor(
        public readonly payload: Readonly<PublishEventCommandPayload>,
        public readonly entityManager?: EntityManager,
    ) {}
}
