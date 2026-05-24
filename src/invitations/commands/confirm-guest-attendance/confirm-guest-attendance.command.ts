import { EntityManager } from 'typeorm';

export interface ConfirmGuestAttendanceCommandPayload {
    guestId: string;
    ownerId: string;
    willAttend: boolean | null;
    /**
     * Nombre legible del usuario que registra la asistencia.
     * Se denormaliza en `event_activity.actor_label`.
     */
    actorLabel: string;
}

export class ConfirmGuestAttendanceCommand {
    constructor(
        public readonly payload: Readonly<ConfirmGuestAttendanceCommandPayload>,
        public readonly entityManager?: EntityManager,
    ) {}
}
