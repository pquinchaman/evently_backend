import { GuestAgeGroup } from '../../../domain/enums/guest-age-group.enum';

export interface PrimaryGuestPayload {
    fullName: string;
    ageGroup?: GuestAgeGroup;
    email?: string;
    phone?: string;
}

export interface CreateInvitationGroupCommandPayload {
    eventId: string;
    ownerId: string;
    invitationLabel?: string;
    openCompanionCapacity?: number;
    primaryGuest: PrimaryGuestPayload;
    /**
     * Nombre legible del usuario que crea el grupo de invitación.
     * Se denormaliza en `event_activity.actor_label`.
     */
    actorLabel: string;
}

export class CreateInvitationGroupCommand {
    constructor(
        public readonly payload: Readonly<CreateInvitationGroupCommandPayload>,
    ) {}
}
