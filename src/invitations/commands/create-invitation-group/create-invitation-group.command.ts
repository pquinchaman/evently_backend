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
}

export class CreateInvitationGroupCommand {
    constructor(
        public readonly payload: Readonly<CreateInvitationGroupCommandPayload>,
    ) {}
}
