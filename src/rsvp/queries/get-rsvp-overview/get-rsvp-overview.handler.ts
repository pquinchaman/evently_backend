import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { GetRsvpOverviewQuery } from './get-rsvp-overview.query';
import { RsvpEventSummaryItem } from '../../http/responses/rsvp-overview.response.dto';

interface RawSummaryRow {
    eventId: string;
    eventTitle: string;
    eventStartsAt: Date;
    eventTimeZone: string;
    eventVenueName: string | null;
    totalGuests: string;
    confirmedGuests: string;
    declinedGuests: string;
    pendingGuests: string;
    confirmedOpenCompanions: string;
}

@Injectable()
@QueryHandler(GetRsvpOverviewQuery)
export class GetRsvpOverviewHandler
    implements IQueryHandler<GetRsvpOverviewQuery, RsvpEventSummaryItem[]>
{
    constructor(
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
    ) {}

    async execute(query: GetRsvpOverviewQuery): Promise<RsvpEventSummaryItem[]> {
        const { workspaceId, userId } = query;

        const rows: RawSummaryRow[] = await this.eventRepository
            .createQueryBuilder('event')
            .select('event.id', 'eventId')
            .addSelect('event.title', 'eventTitle')
            .addSelect('event.startsAt', 'eventStartsAt')
            .addSelect('event.timeZone', 'eventTimeZone')
            .addSelect('event.venueName', 'eventVenueName')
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
                'COALESCE(SUM(rsvp.confirmed_companions), 0)',
                'confirmedOpenCompanions',
            )
            .leftJoin('event.invitationGroups', 'group', 'group.archived_at IS NULL')
            .leftJoin('group.guests', 'guest', 'guest.removed_at IS NULL')
            .leftJoin('group.rsvp', 'rsvp')
            .where(
                '(event.workspaceId = :workspaceId OR EXISTS (SELECT 1 FROM event_collaborators ec WHERE ec.event_id = event.id AND ec.user_id = :userId))',
                { workspaceId, userId },
            )
            .andWhere('event.status != :archived', { archived: EventStatus.ARCHIVED })
            .andWhere('event.canRsvp = :enabled', { enabled: true })
            .groupBy('event.id')
            .having('COUNT(DISTINCT group.id) > 0')
            .orderBy('event.startsAt', 'DESC')
            .getRawMany<RawSummaryRow>();

        return rows.map((row) => {
            const confirmed = Number(row.confirmedGuests);
            const total     = Number(row.totalGuests);
            return {
                eventId:               row.eventId,
                eventTitle:            row.eventTitle,
                eventStartsAt:         new Date(row.eventStartsAt).toISOString(),
                eventTimeZone:         row.eventTimeZone,
                eventLocationName:     row.eventVenueName ?? null,
                totalGuests:           total,
                confirmedGuests:       confirmed,
                declinedGuests:        Number(row.declinedGuests),
                pendingGuests:         Number(row.pendingGuests),
                confirmedOpenCompanions: Number(row.confirmedOpenCompanions),
                confirmationRate:      total > 0 ? Math.round((confirmed / total) * 100) : 0,
            };
        });
    }
}
