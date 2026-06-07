import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { EventType } from '../../../domain/enums/event-type.enum';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';
import { FindWorkspaceReportsQuery } from './find-workspace-reports.query';
import {
    WorkspaceReportsResult,
    MonthlyActivity,
    OrganizerReportStat,
    CollaboratorStat,
} from './find-workspace-reports.result';

@Injectable()
@QueryHandler(FindWorkspaceReportsQuery)
export class FindWorkspaceReportsHandler
    implements IQueryHandler<FindWorkspaceReportsQuery, WorkspaceReportsResult>
{
    constructor(
        @InjectDataSource()
        private readonly dataSource: DataSource,
    ) {}

    async execute(query: FindWorkspaceReportsQuery): Promise<WorkspaceReportsResult> {
        const { workspaceId } = query;

        const [typeRows, guestRows, activityRows, rsvpRows, organizerRows, externalRows] = await Promise.all([

            // ── Event type distribution (also gives total events) ─────────────────
            this.dataSource.query<Array<{ type: string; cnt: string }>>(
                `SELECT type, COUNT(*) AS cnt
                 FROM events
                 WHERE workspace_id = ?
                 GROUP BY type
                 ORDER BY cnt DESC`,
                [workspaceId],
            ),

            // ── Total historical guests ───────────────────────────────────────────
            this.dataSource.query<Array<{ total_guests: string }>>(
                `SELECT COUNT(DISTINCT g.id) AS total_guests
                 FROM guests g
                 JOIN invitation_groups ig ON ig.id = g.invitation_group_id AND ig.archived_at IS NULL
                 JOIN events e ON e.id = ig.event_id
                 WHERE e.workspace_id = ? AND g.removed_at IS NULL`,
                [workspaceId],
            ),

            // ── Monthly activity — last 12 months ─────────────────────────────────
            this.dataSource.query<Array<{ month: string; created_count: string; completed_count: string }>>(
                `SELECT
                   DATE_FORMAT(created_at, '%Y-%m')                                      AS month,
                   COUNT(*)                                                               AS created_count,
                   SUM(CASE WHEN starts_at < NOW() THEN 1 ELSE 0 END)                    AS completed_count
                 FROM events
                 WHERE workspace_id = ?
                   AND created_at >= DATE_FORMAT(DATE_SUB(NOW(), INTERVAL 11 MONTH), '%Y-%m-01')
                 GROUP BY month
                 ORDER BY month ASC`,
                [workspaceId],
            ),

            // ── Confirmation rates: overall + last calendar month ─────────────────
            this.dataSource.query<Array<{
                confirmed_overall: string;
                total_overall: string;
                confirmed_last_month: string;
                total_last_month: string;
            }>>(
                `SELECT
                   SUM(CASE WHEN g.is_attending = 1 THEN 1 ELSE 0 END)         AS confirmed_overall,
                   COUNT(g.id)                                                  AS total_overall,
                   SUM(CASE WHEN g.is_attending = 1
                     AND e.starts_at >= DATE_FORMAT(DATE_SUB(NOW(), INTERVAL 1 MONTH), '%Y-%m-01')
                     AND e.starts_at <  DATE_FORMAT(NOW(), '%Y-%m-01')
                     THEN 1 ELSE 0 END)                                         AS confirmed_last_month,
                   SUM(CASE WHEN
                     e.starts_at >= DATE_FORMAT(DATE_SUB(NOW(), INTERVAL 1 MONTH), '%Y-%m-01')
                     AND e.starts_at <  DATE_FORMAT(NOW(), '%Y-%m-01')
                     THEN 1 ELSE 0 END)                                         AS total_last_month
                 FROM guests g
                 JOIN invitation_groups ig ON ig.id = g.invitation_group_id AND ig.archived_at IS NULL
                 JOIN events e ON e.id = ig.event_id
                 WHERE e.workspace_id = ? AND e.can_rsvp = 1 AND g.removed_at IS NULL`,
                [workspaceId],
            ),

            // ── Organizer stats — all-time, includes archived events ──────────────
            this.dataSource.query<Array<{
                user_id: string;
                full_name: string;
                role: string;
                event_count: string;
                avg_confirmation_rate: string | null;
            }>>(
                `SELECT
                   wm.user_id,
                   u.full_name,
                   wm.role,
                   COUNT(DISTINCT e.id) AS event_count,
                   ROUND(AVG(
                     CASE WHEN e.can_rsvp = 1 AND gt.total_guests > 0
                       THEN (gt.confirmed_guests / gt.total_guests) * 100
                       ELSE NULL
                     END
                   )) AS avg_confirmation_rate
                 FROM workspace_members wm
                 JOIN users u ON u.id = wm.user_id
                 LEFT JOIN events e
                     ON e.workspace_id = ?
                     AND (
                       e.created_by_id = wm.user_id
                       OR EXISTS (
                         SELECT 1 FROM event_collaborators ec
                         WHERE ec.event_id = e.id
                           AND ec.user_id = wm.user_id
                           AND ec.deleted_at IS NULL
                       )
                     )
                 LEFT JOIN (
                   SELECT ig.event_id,
                     COUNT(g.id)                                                  AS total_guests,
                     SUM(CASE WHEN g.is_attending = 1 THEN 1 ELSE 0 END)         AS confirmed_guests
                   FROM invitation_groups ig
                   LEFT JOIN guests g ON g.invitation_group_id = ig.id AND g.removed_at IS NULL
                   WHERE ig.archived_at IS NULL
                   GROUP BY ig.event_id
                 ) gt ON gt.event_id = e.id
                 WHERE wm.workspace_id = ? AND wm.deleted_at IS NULL
                 GROUP BY wm.user_id, u.full_name, wm.role
                 ORDER BY event_count DESC`,
                [workspaceId, workspaceId],
            ),

            // ── Collaborators without workspace membership ────────────────────────
            this.dataSource.query<Array<{
                user_id: string;
                full_name: string;
                event_count: string;
                avg_confirmation_rate: string | null;
            }>>(
                `SELECT
                   ec.user_id,
                   u.full_name,
                   COUNT(DISTINCT ec.event_id)  AS event_count,
                   ROUND(AVG(
                     CASE WHEN e.can_rsvp = 1 AND gt.total_guests > 0
                       THEN (gt.confirmed_guests / gt.total_guests) * 100
                       ELSE NULL
                     END
                   )) AS avg_confirmation_rate
                 FROM event_collaborators ec
                 JOIN users u ON u.id = ec.user_id
                 JOIN events e ON e.id = ec.event_id AND e.workspace_id = ?
                 LEFT JOIN (
                   SELECT ig.event_id,
                     COUNT(g.id)                                           AS total_guests,
                     SUM(CASE WHEN g.is_attending = 1 THEN 1 ELSE 0 END)  AS confirmed_guests
                   FROM invitation_groups ig
                   LEFT JOIN guests g ON g.invitation_group_id = ig.id AND g.removed_at IS NULL
                   WHERE ig.archived_at IS NULL
                   GROUP BY ig.event_id
                 ) gt ON gt.event_id = e.id
                 WHERE ec.deleted_at IS NULL
                   AND NOT EXISTS (
                     SELECT 1 FROM workspace_members wm
                     WHERE wm.workspace_id = ?
                       AND wm.user_id = ec.user_id
                       AND wm.deleted_at IS NULL
                   )
                 GROUP BY ec.user_id, u.full_name
                 ORDER BY event_count DESC`,
                [workspaceId, workspaceId],
            ),
        ]);

        // ── usageMetrics ─────────────────────────────────────────────────────────
        const totalEvents    = typeRows.reduce((sum, r) => sum + Number(r.cnt), 0);
        const topRow         = typeRows[0] ?? null;
        const totalGuests    = Number(guestRows[0]?.total_guests ?? 0);

        // ── activityByMonth — fill missing months with zeros ──────────────────────
        const activityMap = new Map(activityRows.map((r) => [r.month, r]));
        const activityByMonth: MonthlyActivity[] = [];
        const now = new Date();
        for (let i = 11; i >= 0; i--) {
            const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            const row = activityMap.get(key);
            activityByMonth.push({
                month:     key,
                created:   row ? Number(row.created_count)   : 0,
                completed: row ? Number(row.completed_count) : 0,
            });
        }

        // ── confirmationRate ─────────────────────────────────────────────────────
        const rsvp             = rsvpRows[0];
        const totalOverall     = Number(rsvp?.total_overall     ?? 0);
        const confirmedOverall = Number(rsvp?.confirmed_overall ?? 0);
        const totalLastMonth   = Number(rsvp?.total_last_month  ?? 0);
        const confirmedLast    = Number(rsvp?.confirmed_last_month ?? 0);

        const overall   = totalOverall   > 0 ? Math.round((confirmedOverall / totalOverall)   * 100) : 0;
        const lastMonth = totalLastMonth > 0 ? Math.round((confirmedLast    / totalLastMonth)  * 100) : null;
        const delta     = lastMonth != null  ? overall - lastMonth : null;

        // ── organizerStats ────────────────────────────────────────────────────────
        const organizerStats: OrganizerReportStat[] = organizerRows.map((row) => ({
            userId:           row.user_id,
            fullName:         row.full_name,
            role:             row.role as WorkspaceMemberRole,
            eventCount:       Number(row.event_count),
            confirmationRate: row.avg_confirmation_rate != null ? Number(row.avg_confirmation_rate) : null,
        }));

        // ── collaboratorStats ─────────────────────────────────────────────────────
        const collaboratorStats: CollaboratorStat[] = externalRows.map((row) => ({
            userId:           row.user_id,
            fullName:         row.full_name,
            eventCount:       Number(row.event_count),
            confirmationRate: row.avg_confirmation_rate != null ? Number(row.avg_confirmation_rate) : null,
        }));

        return {
            usageMetrics: {
                totalEvents,
                totalGuests,
                topEventType:      topRow ? topRow.type as EventType : null,
                topEventTypeCount: topRow ? Number(topRow.cnt) : 0,
            },
            activityByMonth,
            confirmationRate: { overall, lastMonth, delta },
            organizerStats,
            collaboratorStats,
        };
    }
}
