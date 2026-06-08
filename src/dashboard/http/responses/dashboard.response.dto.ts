import { EventType } from '../../../domain/enums/event-type.enum';
import { EventStatus } from '../../../domain/enums/event-status.enum';

export class DashboardStatsDto {
    totalEvents: number;
    upcomingEvents: number;
    totalGuests: number;
    confirmedGuests: number;
    declinedGuests: number;
    pendingGuests: number;
    confirmationRate: number;
    confirmedThisMonth: number;
}

export class DashboardEventItemDto {
    eventId: string;
    eventTitle: string;
    type: EventType;
    eventStartsAt: string;
    eventTimeZone: string;
    eventVenueName: string | null;
    status: EventStatus;
    canRsvp: boolean;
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

export class DashboardResponseDto {
    stats: DashboardStatsDto;
    nextEvent: DashboardEventItemDto | null;
    events: DashboardEventItemDto[];
}
