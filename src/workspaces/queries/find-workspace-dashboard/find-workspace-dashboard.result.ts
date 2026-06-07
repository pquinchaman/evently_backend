import { EventStatus } from '../../../domain/enums/event-status.enum';
import { EventType } from '../../../domain/enums/event-type.enum';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';

export interface UpcomingEventItem {
    id: string;
    title: string;
    status: EventStatus;
    startsAt: Date;
    venueName: string | null;
}

export interface OrganizerEventCount {
    userId: string;
    fullName: string;
    role: WorkspaceMemberRole;
    eventCount: number;
    confirmationRate: number | null;
}

export interface WorkspaceMemberStats {
    total: number;
    active: number;
    pending: number;
}

export interface WorkspaceDashboardStats {
    totalEvents: number;
    upcomingEvents: number;
    totalGuests: number;
    confirmedGuests: number;
    declinedGuests: number;
    pendingGuests: number;
    confirmationRate: number;
    confirmedThisMonth: number;
}

export interface WorkspaceDashboardEventItem {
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

export interface WorkspaceDashboardResult {
    eventCounts: {
        draft: number;
        published: number;
        cancelled: number;
        archived: number;
        total: number;
    };
    upcomingEvents: UpcomingEventItem[];
    totalConfirmedRsvps: number;
    memberStats: WorkspaceMemberStats;
    eventsByOrganizer: OrganizerEventCount[];
    stats: WorkspaceDashboardStats;
    events: WorkspaceDashboardEventItem[];
}
