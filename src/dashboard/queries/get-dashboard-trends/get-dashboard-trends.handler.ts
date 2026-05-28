import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RsvpEntity } from '../../../domain/entities/rsvp.entity';
import { RsvpStatus } from '../../../domain/enums/rsvp-status.enum';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { GetDashboardTrendsQuery } from './get-dashboard-trends.query';
import { DashboardTrendPoint, GetDashboardTrendsResult } from './get-dashboard-trends.result';

@Injectable()
@QueryHandler(GetDashboardTrendsQuery)
export class GetDashboardTrendsHandler
    implements IQueryHandler<GetDashboardTrendsQuery, GetDashboardTrendsResult>
{
    constructor(
        @InjectRepository(RsvpEntity)
        private readonly rsvpRepository: Repository<RsvpEntity>,
    ) {}

    async execute(query: GetDashboardTrendsQuery): Promise<GetDashboardTrendsResult> {
        const { workspaceId } = query;

        const now = new Date();
        const thirtyDaysAgo = new Date(now);
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
        thirtyDaysAgo.setHours(0, 0, 0, 0);

        const rows = await this.rsvpRepository
            .createQueryBuilder('rsvp')
            .select('DATE(rsvp.confirmedAt)', 'date')
            .addSelect('COUNT(*)', 'count')
            .innerJoin('rsvp.invitationGroup', 'group', 'group.archivedAt IS NULL')
            .innerJoin('group.event', 'event')
            .where('event.workspaceId = :workspaceId', { workspaceId })
            .andWhere('event.status != :archived', { archived: EventStatus.ARCHIVED })
            .andWhere('rsvp.status = :confirmed', { confirmed: RsvpStatus.CONFIRMED })
            .andWhere('rsvp.confirmedAt >= :thirtyDaysAgo', { thirtyDaysAgo })
            .groupBy('DATE(rsvp.confirmedAt)')
            .orderBy('DATE(rsvp.confirmedAt)', 'ASC')
            .getRawMany<{ date: string | Date; count: string }>();

        const countMap = new Map<string, number>();
        for (const row of rows) {
            const dateStr = row.date instanceof Date
                ? row.date.toISOString().substring(0, 10)
                : String(row.date).substring(0, 10);
            countMap.set(dateStr, Number(row.count));
        }

        const result: DashboardTrendPoint[] = [];
        for (let i = 29; i >= 0; i--) {
            const d = new Date(now);
            d.setDate(d.getDate() - i);
            const dateStr = d.toISOString().substring(0, 10);
            result.push({ date: dateStr, count: countMap.get(dateStr) ?? 0 });
        }

        return result;
    }
}
