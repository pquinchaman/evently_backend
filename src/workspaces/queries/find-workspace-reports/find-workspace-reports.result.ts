import { EventType } from '../../../domain/enums/event-type.enum';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';

export interface MonthlyActivity {
    month: string;       // 'YYYY-MM'
    created: number;
    completed: number;   // events whose starts_at is in the past
}

export interface OrganizerReportStat {
    userId: string;
    fullName: string;
    role: WorkspaceMemberRole;
    eventCount: number;
    confirmationRate: number | null;
}

export interface CollaboratorStat {
    userId: string;
    fullName: string;
    eventCount: number;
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
    confirmationRate: {
        overall: number;
        lastMonth: number | null;
        delta: number | null;
    };
    organizerStats: OrganizerReportStat[];
    collaboratorStats: CollaboratorStat[];
}
