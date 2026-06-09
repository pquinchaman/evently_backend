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
    GuestMonthlyActivity,
    OrganizerReportStat,
    CollaboratorStat,
} from './find-workspace-reports.result';

function buildMonthRange(dateFrom?: string, dateTo?: string): string[] {
    const now   = new Date();
    const start = dateFrom ? new Date(dateFrom) : new Date(now.getFullYear(), now.getMonth() - 11, 1);
    const end   = dateTo   ? new Date(dateTo)   : now;

    const months: string[] = [];
    const cur  = new Date(start.getFullYear(), start.getMonth(), 1);
    const last = new Date(end.getFullYear(),   end.getMonth(),   1);
    while (cur <= last && months.length <= 24) {
        months.push(`${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}`);
        cur.setMonth(cur.getMonth() + 1);
    }
    return months.length > 0 ? months : [`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`];
}

function buildDateSql(col: string, dateFrom?: string, dateTo?: string): string {
    const parts: string[] = [];
    if (dateFrom) parts.push(`AND ${col} >= ?`);
    if (dateTo)   parts.push(`AND ${col} <= ?`);
    return parts.join(' ');
}

function buildDateParams(dateFrom?: string, dateTo?: string): string[] {
    const params: string[] = [];
    if (dateFrom) params.push(dateFrom);
    if (dateTo)   params.push(dateTo + ' 23:59:59');
    return params;
}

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
        const { workspaceId, dateFrom, dateTo } = query;

        // ── Date-range helpers ────────────────────────────────────────────────────
        const months    = buildMonthRange(dateFrom, dateTo);
        const chartFrom = months[0] + '-01';
        const chartTo   = dateTo ? dateTo + ' 23:59:59' : null;

        // Guest date filter fragments (applied to g.created_at)
        const gDateSql    = buildDateSql('g.created_at', dateFrom, dateTo);
        const gDateParams = buildDateParams(dateFrom, dateTo);

        // Event date filter fragments (applied to e.starts_at for type/event queries)
        const eDateSql    = buildDateSql('e.starts_at', dateFrom, dateTo);
        const eDateParams = buildDateParams(dateFrom, dateTo);

        const [typeRows, guestRows, activityRows, guestActivityRows, rsvpRows, organizerRows, externalRows] = await Promise.all([

            // ── Event type distribution ───────────────────────────────────────────
            this.dataSource.query<Array<{ type: string; cnt: string }>>(
                `SELECT type, COUNT(*) AS cnt
                 FROM events e
                 WHERE e.workspace_id = ? ${eDateSql}
                 GROUP BY type
                 ORDER BY cnt DESC`,
                [workspaceId, ...eDateParams],
            ),

            // ── Total guests in period ────────────────────────────────────────────
            this.dataSource.query<Array<{ total_guests: string }>>(
                `SELECT COUNT(DISTINCT g.id) AS total_guests
                 FROM guests g
                 JOIN invitation_groups ig ON ig.id = g.invitation_group_id AND ig.archived_at IS NULL
                 JOIN events e ON e.id = ig.event_id
                 WHERE e.workspace_id = ? AND g.removed_at IS NULL ${gDateSql}`,
                [workspaceId, ...gDateParams],
            ),

            // ── Monthly event activity ────────────────────────────────────────────
            this.dataSource.query<Array<{ month: string; created_count: string; completed_count: string }>>(
                `SELECT
                   DATE_FORMAT(created_at, '%Y-%m')                                AS month,
                   COUNT(*)                                                         AS created_count,
                   SUM(CASE WHEN starts_at < NOW() THEN 1 ELSE 0 END)              AS completed_count
                 FROM events
                 WHERE workspace_id = ?
                   AND created_at >= ?
                   ${chartTo ? 'AND created_at <= ?' : ''}
                 GROUP BY month
                 ORDER BY month ASC`,
                [workspaceId, chartFrom, ...(chartTo ? [chartTo] : [])],
            ),

            // ── Monthly guest activity ────────────────────────────────────────────
            this.dataSource.query<Array<{ month: string; registered: string; confirmed: string }>>(
                `SELECT
                   DATE_FORMAT(g.created_at, '%Y-%m')                              AS month,
                   COUNT(*)                                                         AS registered,
                   SUM(CASE WHEN g.is_attending = 1 THEN 1 ELSE 0 END)             AS confirmed
                 FROM guests g
                 JOIN invitation_groups ig ON ig.id = g.invitation_group_id AND ig.archived_at IS NULL
                 JOIN events e ON e.id = ig.event_id AND e.can_rsvp = 1
                 WHERE g.removed_at IS NULL
                   AND e.workspace_id = ?
                   AND g.created_at >= ?
                   ${chartTo ? 'AND g.created_at <= ?' : ''}
                 GROUP BY month
                 ORDER BY month ASC`,
                [workspaceId, chartFrom, ...(chartTo ? [chartTo] : [])],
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
                 WHERE e.workspace_id = ? AND e.can_rsvp = 1 AND g.removed_at IS NULL ${gDateSql}`,
                [workspaceId, ...gDateParams],
            ),

            // ── Organizer stats — personal contribution per workspace member ──────
            this.dataSource.query<Array<{
                user_id: string;
                full_name: string;
                role: string;
                groups_created: string;
                guests_registered: string;
                guests_confirmed: string;
                confirmation_rate: string | null;
            }>>(
                `SELECT
                   wm.user_id,
                   u.full_name,
                   wm.role,
                   COALESCE(ig_agg.groups_created, 0)   AS groups_created,
                   COALESCE(g_agg.guests_registered, 0) AS guests_registered,
                   COALESCE(g_agg.guests_confirmed, 0)  AS guests_confirmed,
                   g_agg.confirmation_rate               AS confirmation_rate
                 FROM workspace_members wm
                 JOIN users u ON u.id = wm.user_id
                 LEFT JOIN (
                   SELECT ig.created_by_id, COUNT(*) AS groups_created
                   FROM invitation_groups ig
                   JOIN events e ON e.id = ig.event_id
                   WHERE e.workspace_id = ? AND ig.archived_at IS NULL
                   GROUP BY ig.created_by_id
                 ) ig_agg ON ig_agg.created_by_id = wm.user_id
                 LEFT JOIN (
                   SELECT
                     g.created_by_id,
                     COUNT(*)                                                           AS guests_registered,
                     SUM(CASE WHEN g.is_attending = 1 THEN 1 ELSE 0 END)               AS guests_confirmed,
                     ROUND(SUM(CASE WHEN g.is_attending = 1 THEN 1 ELSE 0 END) / COUNT(*) * 100)
                                                                                        AS confirmation_rate
                   FROM guests g
                   JOIN invitation_groups ig ON ig.id = g.invitation_group_id AND ig.archived_at IS NULL
                   JOIN events e ON e.id = ig.event_id AND e.can_rsvp = 1
                   WHERE g.removed_at IS NULL AND e.workspace_id = ? ${gDateSql}
                   GROUP BY g.created_by_id
                 ) g_agg ON g_agg.created_by_id = wm.user_id
                 WHERE wm.workspace_id = ? AND wm.deleted_at IS NULL
                 ORDER BY guests_registered DESC, groups_created DESC`,
                [workspaceId, workspaceId, ...gDateParams, workspaceId],
            ),

            // ── Collaborators without workspace membership ────────────────────────
            this.dataSource.query<Array<{
                user_id: string;
                full_name: string;
                groups_created: string;
                guests_registered: string;
                guests_confirmed: string;
                confirmation_rate: string | null;
            }>>(
                `SELECT
                   contrib.user_id,
                   u.full_name,
                   COALESCE(ig_agg.groups_created, 0)   AS groups_created,
                   COALESCE(g_agg.guests_registered, 0) AS guests_registered,
                   COALESCE(g_agg.guests_confirmed, 0)  AS guests_confirmed,
                   g_agg.confirmation_rate               AS confirmation_rate
                 FROM (
                   SELECT DISTINCT ig.created_by_id AS user_id
                   FROM invitation_groups ig
                   JOIN events e ON e.id = ig.event_id AND e.workspace_id = ?
                   WHERE ig.archived_at IS NULL
                   UNION
                   SELECT DISTINCT g.created_by_id AS user_id
                   FROM guests g
                   JOIN invitation_groups ig ON ig.id = g.invitation_group_id AND ig.archived_at IS NULL
                   JOIN events e ON e.id = ig.event_id AND e.workspace_id = ?
                   WHERE g.removed_at IS NULL
                 ) contrib
                 JOIN users u ON u.id = contrib.user_id
                 LEFT JOIN (
                   SELECT ig.created_by_id, COUNT(*) AS groups_created
                   FROM invitation_groups ig
                   JOIN events e ON e.id = ig.event_id AND e.workspace_id = ?
                   WHERE ig.archived_at IS NULL
                   GROUP BY ig.created_by_id
                 ) ig_agg ON ig_agg.created_by_id = contrib.user_id
                 LEFT JOIN (
                   SELECT
                     g.created_by_id,
                     COUNT(*)                                                           AS guests_registered,
                     SUM(CASE WHEN g.is_attending = 1 THEN 1 ELSE 0 END)               AS guests_confirmed,
                     ROUND(SUM(CASE WHEN g.is_attending = 1 THEN 1 ELSE 0 END) / COUNT(*) * 100)
                                                                                        AS confirmation_rate
                   FROM guests g
                   JOIN invitation_groups ig ON ig.id = g.invitation_group_id AND ig.archived_at IS NULL
                   JOIN events e ON e.id = ig.event_id AND e.can_rsvp = 1
                   WHERE g.removed_at IS NULL AND e.workspace_id = ? ${gDateSql}
                   GROUP BY g.created_by_id
                 ) g_agg ON g_agg.created_by_id = contrib.user_id
                 WHERE NOT EXISTS (
                   SELECT 1 FROM workspace_members wm
                   WHERE wm.workspace_id = ? AND wm.user_id = contrib.user_id AND wm.deleted_at IS NULL
                 )
                 ORDER BY guests_registered DESC, groups_created DESC`,
                [workspaceId, workspaceId, workspaceId, workspaceId, ...gDateParams, workspaceId],
            ),
        ]);

        // ── usageMetrics ─────────────────────────────────────────────────────────
        const totalEvents = typeRows.reduce((sum, r) => sum + Number(r.cnt), 0);
        const topRow      = typeRows[0] ?? null;
        const totalGuests = Number(guestRows[0]?.total_guests ?? 0);

        // ── activityByMonth — fill month range with zeros ─────────────────────────
        const activityMap    = new Map(activityRows.map((r) => [r.month, r]));
        const activityByMonth: MonthlyActivity[] = months.map((key) => {
            const row = activityMap.get(key);
            return { month: key, created: row ? Number(row.created_count) : 0, completed: row ? Number(row.completed_count) : 0 };
        });

        // ── guestActivityByMonth — fill month range with zeros ────────────────────
        const guestActivityMap    = new Map(guestActivityRows.map((r) => [r.month, r]));
        const guestActivityByMonth: GuestMonthlyActivity[] = months.map((key) => {
            const row = guestActivityMap.get(key);
            return { month: key, registered: row ? Number(row.registered) : 0, confirmed: row ? Number(row.confirmed) : 0 };
        });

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
            groupsCreated:    Number(row.groups_created),
            guestsRegistered: Number(row.guests_registered),
            guestsConfirmed:  Number(row.guests_confirmed),
            confirmationRate: row.confirmation_rate != null ? Number(row.confirmation_rate) : null,
        }));

        // ── collaboratorStats ─────────────────────────────────────────────────────
        const collaboratorStats: CollaboratorStat[] = externalRows.map((row) => ({
            userId:           row.user_id,
            fullName:         row.full_name,
            groupsCreated:    Number(row.groups_created),
            guestsRegistered: Number(row.guests_registered),
            guestsConfirmed:  Number(row.guests_confirmed),
            confirmationRate: row.confirmation_rate != null ? Number(row.confirmation_rate) : null,
        }));

        return {
            usageMetrics: { totalEvents, totalGuests, topEventType: topRow ? topRow.type as EventType : null, topEventTypeCount: topRow ? Number(topRow.cnt) : 0 },
            activityByMonth,
            guestActivityByMonth,
            confirmationRate: { overall, lastMonth, delta },
            organizerStats,
            collaboratorStats,
        };
    }
}
