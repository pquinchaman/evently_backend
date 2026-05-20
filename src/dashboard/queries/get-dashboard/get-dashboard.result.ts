import { EventType } from '../../../domain/enums/event-type.enum';
import { EventStatus } from '../../../domain/enums/event-status.enum';

export interface DashboardStats {
    totalEvents: number;
    upcomingEvents: number;
    totalGuests: number;
    confirmedGuests: number;
    declinedGuests: number;
    pendingGuests: number;
    confirmationRate: number;
    confirmedThisMonth: number;
}

export interface DashboardEventItem {
    eventId: string;
    eventTitle: string;
    eventType: EventType;
    eventStartsAt: string;
    eventTimeZone: string;
    eventLocationName: string | null;
    status: EventStatus;
    rsvpEnabled: boolean;
    totalGuests: number;
    confirmedGuests: number | null;
    declinedGuests: number | null;
    pendingGuests: number | null;
    confirmationRate: number | null;
    seniorsCount: number;
    adultsCount: number;
    teensCount: number;
    childrenCount: number;
    confirmedOpenCompanions: number;
}

export interface GetDashboardResult {
    stats: DashboardStats;
    nextEvent: DashboardEventItem | null;
    events: DashboardEventItem[];
}
