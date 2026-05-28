import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEntity } from '../../../domain/entities/event.entity';
import { RsvpEntity } from '../../../domain/entities/rsvp.entity';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { EventType } from '../../../domain/enums/event-type.enum';
import { RsvpStatus } from '../../../domain/enums/rsvp-status.enum';
import { GetDashboardQuery } from './get-dashboard.query';
import {
    DashboardEventItem,
    GetDashboardResult,
    DashboardStats,
} from './get-dashboard.result';

interface RawDashboardRow {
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
@QueryHandler(GetDashboardQuery)
export class GetDashboardHandler
    implements IQueryHandler<GetDashboardQuery, GetDashboardResult>
{
    constructor(
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
        @InjectRepository(RsvpEntity)
        private readonly rsvpRepository: Repository<RsvpEntity>,
    ) {}

    async execute(query: GetDashboardQuery): Promise<GetDashboardResult> {
        const { workspaceId } = query;
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        const [rows, confirmedThisMonthRaw] = await Promise.all([
            this.eventRepository
                .createQueryBuilder('event')
                .select('event.id', 'eventId')
                .addSelect('event.title', 'eventTitle')
                .addSelect('event.type', 'type')
                .addSelect('event.startsAt', 'eventStartsAt')
                .addSelect('event.timeZone', 'eventTimeZone')
                .addSelect('event.venueName', 'eventVenueName')
                .addSelect('event.status', 'eventStatus')
                .addSelect('event.canRsvp', 'canRsvp')
                .addSelect('COUNT(DISTINCT guest.id)', 'totalGuests')
                .addSelect(
                    'SUM(CASE WHEN guest.is_attending = 1 THEN 1 ELSE 0 END)',
                    'confirmedGuests',
                )
                .addSelect(
                    'SUM(CASE WHEN guest.is_attending = 0 THEN 1 ELSE 0 END)',
                    'declinedGuests',
                )
                .addSelect(
                    'SUM(CASE WHEN guest.is_attending IS NULL AND guest.id IS NOT NULL THEN 1 ELSE 0 END)',
                    'pendingGuests',
                )
                .addSelect(
                    "SUM(CASE WHEN guest.age_group = 'senior' AND guest.id IS NOT NULL THEN 1 ELSE 0 END)",
                    'seniorsCount',
                )
                .addSelect(
                    "SUM(CASE WHEN guest.age_group = 'adult' AND guest.id IS NOT NULL THEN 1 ELSE 0 END)",
                    'adultsCount',
                )
                .addSelect(
                    "SUM(CASE WHEN guest.age_group = 'teen' AND guest.id IS NOT NULL THEN 1 ELSE 0 END)",
                    'teensCount',
                )
                .addSelect(
                    "SUM(CASE WHEN guest.age_group = 'child' AND guest.id IS NOT NULL THEN 1 ELSE 0 END)",
                    'childrenCount',
                )
                .addSelect(
                    'COALESCE(SUM(rsvp.confirmed_companions), 0)',
                    'confirmedOpenCompanions',
                )
                .leftJoin('event.invitationGroups', 'group', 'group.archived_at IS NULL')
                .leftJoin('group.guests', 'guest', 'guest.removed_at IS NULL')
                .leftJoin('group.rsvp', 'rsvp')
                .where('event.workspaceId = :workspaceId', { workspaceId })
                .andWhere('event.status != :archived', { archived: EventStatus.ARCHIVED })
                .groupBy('event.id')
                .orderBy('event.startsAt', 'ASC')
                .getRawMany<RawDashboardRow>(),

            // Grupos que confirmaron vía formulario público este mes
            this.rsvpRepository
                .createQueryBuilder('rsvp')
                .select('COUNT(*)', 'count')
                .innerJoin('rsvp.invitationGroup', 'group', 'group.archivedAt IS NULL')
                .innerJoin('group.event', 'event')
                .where('event.workspaceId = :workspaceId', { workspaceId })
                .andWhere('event.status != :archived', { archived: EventStatus.ARCHIVED })
                .andWhere('rsvp.status = :confirmed', { confirmed: RsvpStatus.CONFIRMED })
                .andWhere('rsvp.confirmedAt >= :startOfMonth', { startOfMonth })
                .getRawOne<{ count: string }>(),
        ]);

        const confirmedThisMonth = Number(confirmedThisMonthRaw?.count ?? 0);

        const events: DashboardEventItem[] = rows.map((row) => {
            const total    = Number(row.totalGuests);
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
                totalGuests:       total,
                confirmedGuests:   canRsvp ? confirmed : null,
                declinedGuests:    canRsvp ? Number(row.declinedGuests) : null,
                pendingGuests:     canRsvp ? Number(row.pendingGuests) : null,
                confirmationRate:  canRsvp && total > 0
                    ? Math.round((confirmed / total) * 100)
                    : null,
                seniorsCount:             Number(row.seniorsCount),
                adultsCount:              Number(row.adultsCount),
                teensCount:               Number(row.teensCount),
                childrenCount:            Number(row.childrenCount),
                confirmedOpenCompanions:  Number(row.confirmedOpenCompanions),
            };
        });

        const rsvpEvents      = events.filter((e) => e.canRsvp);
        const totalGuests     = rsvpEvents.reduce((sum, e) => sum + e.totalGuests, 0);
        const confirmedGuests = rsvpEvents.reduce((sum, e) => sum + (e.confirmedGuests ?? 0), 0);
        const declinedGuests  = rsvpEvents.reduce((sum, e) => sum + (e.declinedGuests ?? 0), 0);
        const pendingGuests   = rsvpEvents.reduce((sum, e) => sum + (e.pendingGuests ?? 0), 0);
        const upcomingEvents  = events.filter((e) => new Date(e.eventStartsAt) > now).length;
        const nextEvent       = events.find((e) => new Date(e.eventStartsAt) > now) ?? null;

        const stats: DashboardStats = {
            totalEvents:       events.length,
            upcomingEvents,
            totalGuests,
            confirmedGuests,
            declinedGuests,
            pendingGuests,
            confirmationRate:  totalGuests > 0
                ? Math.round((confirmedGuests / totalGuests) * 100)
                : 0,
            confirmedThisMonth,
        };

        return { stats, nextEvent, events };
    }
}
