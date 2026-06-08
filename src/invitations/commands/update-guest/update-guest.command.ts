import { EntityManager } from 'typeorm';
import { GuestAgeGroup } from '../../../domain/enums/guest-age-group.enum';

export interface UpdateGuestCommandPayload {
    id: string;
    workspaceId: string;
    actorUserId: string;
    fullName?: string;
    ageGroup?: GuestAgeGroup;
    email?: string | null;
    phone?: string | null;
    /**
     * Nombre legible del usuario que ejecuta el update.
     * Se denormaliza en `event_activity.actor_label`.
     */
    actorLabel: string;
}

export class UpdateGuestCommand {
    constructor(
        public readonly payload: Readonly<UpdateGuestCommandPayload>,
        public readonly entityManager?: EntityManager,
    ) {}
}
