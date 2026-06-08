import { EntityManager } from 'typeorm';

export interface ArchiveEventCommandPayload {
    id: string;
    workspaceId: string;
    actorUserId: string;
    /**
     * Nombre legible del usuario que archiva el evento.
     * Se denormaliza en `event_activity.actor_label`.
     */
    actorLabel: string;
}

export class ArchiveEventCommand {
    constructor(
        public readonly payload: Readonly<ArchiveEventCommandPayload>,
        public readonly entityManager?: EntityManager,
    ) {}
}
