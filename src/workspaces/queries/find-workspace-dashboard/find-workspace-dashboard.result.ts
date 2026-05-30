import { EventStatus } from '../../../domain/enums/event-status.enum';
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
    eventsByOrganizer: OrganizerEventCount[];
}
