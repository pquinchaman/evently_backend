import { GuestAgeGroup } from '../../../domain/enums/guest-age-group.enum';
import { RsvpStatus } from '../../../domain/enums/rsvp-status.enum';

export interface PublicGuestItem {
    id: string;
    fullName: string;
    ageGroup: GuestAgeGroup;
    isGroupContact: boolean;
    isAttending: boolean | null;
}

export interface PublicRsvpInfo {
    status: RsvpStatus;
    confirmedGuestCount: number;
    confirmedCompanions: number;
    confirmedAt: string | null;
}

export interface PublicInviteResponse {
    event: {
        title: string;
        type: string;
        startsAt: string;
        timeZone: string;
        venueName: string | null;
        venueAddress: string | null;
    };
    invitationGroup: {
        code: string;
        label: string | null;
        companionLimit: number;
        rsvp: PublicRsvpInfo;
        guests: PublicGuestItem[];
    };
}
