import { EntityManager } from 'typeorm';

export interface CancelEventCommandPayload {
    id: string;
    workspaceId: string;
    actorUserId: string;
    /**
     * Nombre legible del usuario que cancela el evento.
     * Se denormaliza en `event_activity.actor_label`.
     */
    actorLabel: string;
}

export class CancelEventCommand {
    constructor(
        public readonly payload: Readonly<CancelEventCommandPayload>,
        public readonly entityManager?: EntityManager,
    ) {}
}
