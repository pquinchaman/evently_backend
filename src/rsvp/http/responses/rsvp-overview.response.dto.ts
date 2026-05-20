import { GuestAgeGroup } from '../../../domain/enums/guest-age-group.enum';
import { RsvpStatus } from '../../../domain/enums/rsvp-status.enum';

export interface RsvpOverviewGuestItem {
    guestId: string;
    fullName: string;
    ageGroup: GuestAgeGroup;
    isGroupContact: boolean;
    willAttend: boolean | null;
}

export interface RsvpOverviewGroupItem {
    groupId: string;
    invitationLabel: string | null;
    invitationCode: string;
    openCompanionCapacity: number;
    rsvpStatus: RsvpStatus;
    confirmedOpenCompanionCount: number;
    confirmedAt: string | null;
    guests: RsvpOverviewGuestItem[];
}

export interface RsvpOverviewEventItem {
    eventId: string;
    eventTitle: string;
    eventStartsAt: string;
    eventTimeZone: string;
    eventLocationName: string | null;
    groups: RsvpOverviewGroupItem[];
}
