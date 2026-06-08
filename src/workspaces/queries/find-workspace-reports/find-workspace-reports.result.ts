import { EventType } from '../../../domain/enums/event-type.enum';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';

export interface MonthlyActivity {
    month: string;       // 'YYYY-MM'
    created: number;
    completed: number;
}

export interface GuestMonthlyActivity {
    month: string;       // 'YYYY-MM'
    registered: number;
    confirmed: number;
}

export interface OrganizerReportStat {
    userId: string;
    fullName: string;
    role: WorkspaceMemberRole;
    groupsCreated: number;
    guestsRegistered: number;
    guestsConfirmed: number;
    confirmationRate: number | null;
}

export interface CollaboratorStat {
    userId: string;
    fullName: string;
    groupsCreated: number;
    guestsRegistered: number;
    guestsConfirmed: number;
    confirmationRate: number | null;
}

export interface WorkspaceReportsResult {
    usageMetrics: {
        totalEvents: number;
        totalGuests: number;
        topEventType: EventType | null;
        topEventTypeCount: number;
    };
    activityByMonth: MonthlyActivity[];
    guestActivityByMonth: GuestMonthlyActivity[];
    confirmationRate: {
        overall: number;
        lastMonth: number | null;
        delta: number | null;
    };
    organizerStats: OrganizerReportStat[];
    collaboratorStats: CollaboratorStat[];
}
