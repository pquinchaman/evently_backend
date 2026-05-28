import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RsvpEntity } from '../../../domain/entities/rsvp.entity';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { RsvpStatus } from '../../../domain/enums/rsvp-status.enum';
import { GetDashboardResponseSpeedQuery } from './get-dashboard-response-speed.query';
import {
    GetDashboardResponseSpeedResult,
    ResponseSpeedEventItem,
} from './get-dashboard-response-speed.result';

interface RawResponseSpeedRow {
    eventId: string;
    eventTitle: string;
    avgDays: string | null;
}

@Injectable()
@QueryHandler(GetDashboardResponseSpeedQuery)
export class GetDashboardResponseSpeedHandler
    implements IQueryHandler<GetDashboardResponseSpeedQuery, GetDashboardResponseSpeedResult>
{
    constructor(
        @InjectRepository(RsvpEntity)
        private readonly rsvpRepository: Repository<RsvpEntity>,
    ) {}

    async execute(query: GetDashboardResponseSpeedQuery): Promise<GetDashboardResponseSpeedResult> {
        const { workspaceId } = query;

        const rows = await this.rsvpRepository
            .createQueryBuilder('rsvp')
            .select('event.id', 'eventId')
            .addSelect('event.title', 'eventTitle')
            .addSelect('AVG(DATEDIFF(rsvp.confirmedAt, group.createdAt))', 'avgDays')
            .innerJoin('rsvp.invitationGroup', 'group', 'group.archivedAt IS NULL')
            .innerJoin('group.event', 'event')
            .where('event.workspaceId = :workspaceId', { workspaceId })
            .andWhere('event.status != :archived', { archived: EventStatus.ARCHIVED })
            .andWhere('rsvp.status = :confirmed', { confirmed: RsvpStatus.CONFIRMED })
            .andWhere('rsvp.confirmedAt IS NOT NULL')
            .groupBy('event.id')
            .orderBy('avgDays', 'ASC')
            .getRawMany<RawResponseSpeedRow>();

        const perEvent: ResponseSpeedEventItem[] = rows
            .filter((r) => r.avgDays !== null)
            .map((r) => ({
                eventId: r.eventId,
                eventTitle: r.eventTitle,
                avgDays: Math.round(Number(r.avgDays) * 10) / 10,
            }));

        const globalAvgDays =
            perEvent.length > 0
                ? Math.round((perEvent.reduce((s, e) => s + e.avgDays, 0) / perEvent.length) * 10) / 10
                : 0;

        return { globalAvgDays, perEvent };
    }
}
