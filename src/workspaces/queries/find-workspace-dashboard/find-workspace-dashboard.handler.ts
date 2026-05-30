import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { FindWorkspaceDashboardQuery } from './find-workspace-dashboard.query';
import {
    WorkspaceDashboardResult,
    UpcomingEventItem,
    OrganizerEventCount,
} from './find-workspace-dashboard.result';

@Injectable()
@QueryHandler(FindWorkspaceDashboardQuery)
export class FindWorkspaceDashboardHandler
    implements IQueryHandler<FindWorkspaceDashboardQuery, WorkspaceDashboardResult>
{
    constructor(
        @InjectDataSource()
        private readonly dataSource: DataSource,
    ) {}

    async execute(query: FindWorkspaceDashboardQuery): Promise<WorkspaceDashboardResult> {
        const { workspaceId } = query;

        const [statusRows, upcomingRows, rsvpRows, organizerRows] = await Promise.all([
            this.dataSource.query<Array<{ status: string; count: string }>>(
                `SELECT status, COUNT(*) AS count FROM events WHERE workspace_id = ? GROUP BY status`,
                [workspaceId],
            ),
            this.dataSource.query<Array<{
                id: string;
                title: string;
                status: string;
                starts_at: Date;
                venue_name: string | null;
            }>>(
                `SELECT id, title, status, starts_at, venue_name
                 FROM events
                 WHERE workspace_id = ?
                   AND starts_at BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL 30 DAY)
                 ORDER BY starts_at ASC`,
                [workspaceId],
            ),
            this.dataSource.query<Array<{ total: string }>>(
                `SELECT COALESCE(SUM(r.confirmed_guest_count), 0) AS total
                 FROM rsvps r
                 JOIN invitation_groups ig ON ig.id = r.invitation_group_id AND ig.archived_at IS NULL
                 JOIN events e ON e.id = ig.event_id
                 WHERE e.workspace_id = ? AND e.status = 'published' AND r.status = 'confirmed'`,
                [workspaceId],
            ),
            this.dataSource.query<Array<{
                user_id: string;
                full_name: string;
                role: string;
                event_count: string;
            }>>(
                `SELECT wm.user_id, u.full_name, wm.role, COUNT(DISTINCT ec.event_id) AS event_count
                 FROM workspace_members wm
                 JOIN users u ON u.id = wm.user_id
                 LEFT JOIN event_collaborators ec
                     ON ec.user_id = wm.user_id AND ec.deleted_at IS NULL
                 LEFT JOIN events e
                     ON e.id = ec.event_id AND e.workspace_id = ?
                 WHERE wm.workspace_id = ? AND wm.deleted_at IS NULL
                 GROUP BY wm.user_id, u.full_name, wm.role`,
                [workspaceId, workspaceId],
            ),
        ]);

        const countMap: Record<string, number> = {};
        for (const row of statusRows) {
            countMap[row.status] = Number(row.count);
        }

        const eventCounts = {
            draft: countMap['draft'] ?? 0,
            published: countMap['published'] ?? 0,
            cancelled: countMap['cancelled'] ?? 0,
            archived: countMap['archived'] ?? 0,
            total: Object.values(countMap).reduce((a, b) => a + b, 0),
        };

        const upcomingEvents: UpcomingEventItem[] = upcomingRows.map((row) => ({
            id: row.id,
            title: row.title,
            status: row.status as UpcomingEventItem['status'],
            startsAt: row.starts_at,
            venueName: row.venue_name ?? null,
        }));

        const totalConfirmedRsvps = Number(rsvpRows[0]?.total ?? 0);

        const eventsByOrganizer: OrganizerEventCount[] = organizerRows.map((row) => ({
            userId: row.user_id,
            fullName: row.full_name,
            role: row.role as OrganizerEventCount['role'],
            eventCount: Number(row.event_count),
        }));

        return { eventCounts, upcomingEvents, totalConfirmedRsvps, eventsByOrganizer };
    }
}
