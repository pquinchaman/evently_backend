import { GuestAgeGroup } from '../../../domain/enums/guest-age-group.enum';
import { RsvpStatus } from '../../../domain/enums/rsvp-status.enum';

// ─── Overview (summary list — sin grupos ni guests) ───────────────────────────

export interface RsvpEventSummaryItem {
    eventId: string;
    eventTitle: string;
    eventStartsAt: string;
    eventTimeZone: string;
    eventLocationName: string | null;
    totalGuests: number;
    confirmedGuests: number;
    declinedGuests: number;
    pendingGuests: number;
    confirmedOpenCompanions: number;
    confirmationRate: number;
}

// ─── Detail (un evento con grupos y guests) ───────────────────────────────────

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

export interface RsvpEventDetailItem {
    eventId: string;
    eventTitle: string;
    eventStartsAt: string;
    eventTimeZone: string;
    eventLocationName: string | null;
    groups: RsvpOverviewGroupItem[];
}
