import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { EventType } from '../../../domain/enums/event-type.enum';
import { FindWorkspaceDashboardQuery } from './find-workspace-dashboard.query';
import {
    WorkspaceDashboardResult,
    WorkspaceDashboardStats,
    WorkspaceDashboardEventItem,
    WorkspaceMemberStats,
    UpcomingEventItem,
    OrganizerEventCount,
} from './find-workspace-dashboard.result';

interface RawEventRow {
    eventId: string;
    eventTitle: string;
    type: string;
    eventStartsAt: Date;
    eventTimeZone: string;
    eventVenueName: string | null;
    eventStatus: string;
    canRsvp: number;
    totalGuests: string;
    confirmedGuests: string;
    declinedGuests: string;
    pendingGuests: string;
    seniorsCount: string;
    adultsCount: string;
    teensCount: string;
    childrenCount: string;
    confirmedOpenCompanions: string;
}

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
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        const [statusRows, upcomingRows, rsvpRows, memberRows, organizerRows, eventsRows, confirmedThisMonthRows] =
            await Promise.all([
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
                this.dataSource.query<Array<{ active: string; pending: string }>>(
                    `SELECT
                       (SELECT COUNT(*) FROM workspace_members
                        WHERE workspace_id = ? AND deleted_at IS NULL)             AS active,
                       (SELECT COUNT(*) FROM workspace_member_invitations
                        WHERE workspace_id = ? AND status = 'pending')             AS pending`,
                    [workspaceId, workspaceId],
                ),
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
                         AND e.status != 'archived'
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
                     GROUP BY wm.user_id, u.full_name, wm.role`,
                    [workspaceId, workspaceId],
                ),
                this.dataSource.query<RawEventRow[]>(
                    `SELECT
                       e.id              AS eventId,
                       e.title           AS eventTitle,
                       e.type,
                       e.starts_at       AS eventStartsAt,
                       e.time_zone       AS eventTimeZone,
                       e.venue_name      AS eventVenueName,
                       e.status          AS eventStatus,
                       e.can_rsvp        AS canRsvp,
                       COUNT(DISTINCT g.id)                                                              AS totalGuests,
                       SUM(CASE WHEN g.is_attending = 1 AND g.id IS NOT NULL THEN 1 ELSE 0 END)         AS confirmedGuests,
                       SUM(CASE WHEN g.is_attending = 0 AND g.id IS NOT NULL THEN 1 ELSE 0 END)         AS declinedGuests,
                       SUM(CASE WHEN g.is_attending IS NULL AND g.id IS NOT NULL THEN 1 ELSE 0 END)     AS pendingGuests,
                       SUM(CASE WHEN g.age_group = 'senior' AND g.id IS NOT NULL THEN 1 ELSE 0 END)     AS seniorsCount,
                       SUM(CASE WHEN g.age_group = 'adult'  AND g.id IS NOT NULL THEN 1 ELSE 0 END)     AS adultsCount,
                       SUM(CASE WHEN g.age_group = 'teen'   AND g.id IS NOT NULL THEN 1 ELSE 0 END)     AS teensCount,
                       SUM(CASE WHEN g.age_group = 'child'  AND g.id IS NOT NULL THEN 1 ELSE 0 END)     AS childrenCount,
                       COALESCE(SUM(r.confirmed_companions), 0)                                         AS confirmedOpenCompanions
                     FROM events e
                     LEFT JOIN invitation_groups ig ON ig.event_id = e.id AND ig.archived_at IS NULL
                     LEFT JOIN guests g ON g.invitation_group_id = ig.id AND g.removed_at IS NULL
                     LEFT JOIN rsvps r ON r.invitation_group_id = ig.id
                     WHERE e.workspace_id = ?
                       AND e.status != 'archived'
                     GROUP BY e.id
                     ORDER BY e.starts_at ASC`,
                    [workspaceId],
                ),
                this.dataSource.query<Array<{ count: string }>>(
                    `SELECT COUNT(*) AS count
                     FROM rsvps r
                     JOIN invitation_groups ig ON ig.id = r.invitation_group_id AND ig.archived_at IS NULL
                     JOIN events e ON e.id = ig.event_id
                     WHERE e.workspace_id = ?
                       AND e.status != 'archived'
                       AND r.status = 'confirmed'
                       AND r.confirmed_at >= ?`,
                    [workspaceId, startOfMonth],
                ),
            ]);

        // ── eventCounts ──────────────────────────────────────────────────────────
        const countMap: Record<string, number> = {};
        for (const row of statusRows) {
            countMap[row.status] = Number(row.count);
        }
        const eventCounts = {
            draft:     countMap[EventStatus.DRAFT]      ?? 0,
            published: countMap[EventStatus.PUBLISHED]  ?? 0,
            cancelled: countMap[EventStatus.CANCELLED]  ?? 0,
            archived:  countMap[EventStatus.ARCHIVED]   ?? 0,
            total:     Object.values(countMap).reduce((a, b) => a + b, 0),
        };

        // ── upcomingEvents ───────────────────────────────────────────────────────
        const upcomingEvents: UpcomingEventItem[] = upcomingRows.map((row) => ({
            id:        row.id,
            title:     row.title,
            status:    row.status as UpcomingEventItem['status'],
            startsAt:  row.starts_at,
            venueName: row.venue_name ?? null,
        }));

        // ── totalConfirmedRsvps (legacy aggregate) ───────────────────────────────
        const totalConfirmedRsvps = Number(rsvpRows[0]?.total ?? 0);

        // ── memberStats ──────────────────────────────────────────────────────────
        const active  = Number(memberRows[0]?.active  ?? 0);
        const pending = Number(memberRows[0]?.pending ?? 0);
        const memberStats: WorkspaceMemberStats = {
            total:   active + pending,
            active,
            pending,
        };

        // ── eventsByOrganizer ────────────────────────────────────────────────────
        const eventsByOrganizer: OrganizerEventCount[] = organizerRows.map((row) => ({
            userId:           row.user_id,
            fullName:         row.full_name,
            role:             row.role as OrganizerEventCount['role'],
            eventCount:       Number(row.event_count),
            confirmationRate: row.avg_confirmation_rate != null ? Number(row.avg_confirmation_rate) : null,
        }));

        // ── per-event items ──────────────────────────────────────────────────────
        const events: WorkspaceDashboardEventItem[] = eventsRows.map((row) => {
            const total     = Number(row.totalGuests);
            const confirmed = Number(row.confirmedGuests);
            const canRsvp   = Boolean(Number(row.canRsvp));
            return {
                eventId:        row.eventId,
                eventTitle:     row.eventTitle,
                type:           row.type as EventType,
                eventStartsAt:  new Date(row.eventStartsAt).toISOString(),
                eventTimeZone:  row.eventTimeZone,
                eventVenueName: row.eventVenueName ?? null,
                status:         row.eventStatus as EventStatus,
                canRsvp,
                totalGuests:      total,
                confirmedGuests:  canRsvp ? confirmed : null,
                declinedGuests:   canRsvp ? Number(row.declinedGuests) : null,
                pendingGuests:    canRsvp ? Number(row.pendingGuests) : null,
                confirmationRate: canRsvp && total > 0
                    ? Math.round((confirmed / total) * 100)
                    : null,
                seniorsCount:            Number(row.seniorsCount),
                adultsCount:             Number(row.adultsCount),
                teensCount:              Number(row.teensCount),
                childrenCount:           Number(row.childrenCount),
                confirmedOpenCompanions: Number(row.confirmedOpenCompanions),
            };
        });

        // ── aggregate stats ──────────────────────────────────────────────────────
        const rsvpEvents      = events.filter((e) => e.canRsvp);
        const totalGuests     = rsvpEvents.reduce((sum, e) => sum + e.totalGuests, 0);
        const confirmedGuests = rsvpEvents.reduce((sum, e) => sum + (e.confirmedGuests ?? 0), 0);
        const declinedGuests  = rsvpEvents.reduce((sum, e) => sum + (e.declinedGuests  ?? 0), 0);
        const pendingGuests   = rsvpEvents.reduce((sum, e) => sum + (e.pendingGuests   ?? 0), 0);
        const upcomingCount   = events.filter((e) => new Date(e.eventStartsAt) > now).length;
        const confirmedThisMonth = Number(confirmedThisMonthRows[0]?.count ?? 0);

        const stats: WorkspaceDashboardStats = {
            totalEvents:      events.length,
            upcomingEvents:   upcomingCount,
            totalGuests,
            confirmedGuests,
            declinedGuests,
            pendingGuests,
            confirmationRate: totalGuests > 0
                ? Math.round((confirmedGuests / totalGuests) * 100)
                : 0,
            confirmedThisMonth,
        };

        return { eventCounts, upcomingEvents, totalConfirmedRsvps, memberStats, eventsByOrganizer, stats, events };
    }
}
