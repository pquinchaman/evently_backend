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
    isAttending: boolean | null;
}

export interface RsvpOverviewGroupItem {
    groupId: string;
    label: string | null;
    code: string;
    companionLimit: number;
    rsvpStatus: RsvpStatus;
    confirmedCompanions: number;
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
