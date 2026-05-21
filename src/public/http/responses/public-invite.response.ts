import { GuestAgeGroup } from '../../../domain/enums/guest-age-group.enum';
import { RsvpStatus } from '../../../domain/enums/rsvp-status.enum';

export interface PublicGuestItem {
    id: string;
    fullName: string;
    ageGroup: GuestAgeGroup;
    isGroupContact: boolean;
    willAttend: boolean | null;
}

export interface PublicRsvpInfo {
    status: RsvpStatus;
    confirmedGuestCount: number;
    confirmedOpenCompanionCount: number;
    confirmedAt: string | null;
}

export interface PublicInviteResponse {
    event: {
        title: string;
        eventType: string;
        startsAt: string;
        timeZone: string;
        locationName: string | null;
        locationAddress: string | null;
    };
    invitationGroup: {
        invitationCode: string;
        invitationLabel: string | null;
        openCompanionCapacity: number;
        rsvp: PublicRsvpInfo;
        guests: PublicGuestItem[];
    };
}
