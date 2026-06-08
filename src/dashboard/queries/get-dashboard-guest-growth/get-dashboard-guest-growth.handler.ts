import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GuestEntity } from '../../../domain/entities/guest.entity';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { GetDashboardGuestGrowthQuery } from './get-dashboard-guest-growth.query';
import { GetDashboardGuestGrowthResult, GuestGrowthPoint } from './get-dashboard-guest-growth.result';

@Injectable()
@QueryHandler(GetDashboardGuestGrowthQuery)
export class GetDashboardGuestGrowthHandler
    implements IQueryHandler<GetDashboardGuestGrowthQuery, GetDashboardGuestGrowthResult>
{
    constructor(
        @InjectRepository(GuestEntity)
        private readonly guestRepository: Repository<GuestEntity>,
    ) {}

    async execute(query: GetDashboardGuestGrowthQuery): Promise<GetDashboardGuestGrowthResult> {
        const { workspaceId } = query;

        const now = new Date();
        const thirtyDaysAgo = new Date(now);
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);
        thirtyDaysAgo.setHours(0, 0, 0, 0);

        const rows = await this.guestRepository
            .createQueryBuilder('guest')
            .select('DATE(guest.createdAt)', 'date')
            .addSelect('COUNT(*)', 'count')
            .innerJoin('guest.invitationGroup', 'group', 'group.archivedAt IS NULL')
            .innerJoin('group.event', 'event')
            .where('event.workspaceId = :workspaceId', { workspaceId })
            .andWhere('event.status != :archived', { archived: EventStatus.ARCHIVED })
            .andWhere('guest.removedAt IS NULL')
            .andWhere('guest.createdAt >= :thirtyDaysAgo', { thirtyDaysAgo })
            .groupBy('DATE(guest.createdAt)')
            .orderBy('DATE(guest.createdAt)', 'ASC')
            .getRawMany<{ date: string | Date; count: string }>();

        const countMap = new Map<string, number>();
        for (const row of rows) {
            const dateStr = row.date instanceof Date
                ? row.date.toISOString().substring(0, 10)
                : String(row.date).substring(0, 10);
            countMap.set(dateStr, Number(row.count));
        }

        const result: GuestGrowthPoint[] = [];
        for (let i = 29; i >= 0; i--) {
            const d = new Date(now);
            d.setDate(d.getDate() - i);
            const dateStr = d.toISOString().substring(0, 10);
            result.push({ date: dateStr, count: countMap.get(dateStr) ?? 0 });
        }

        return result;
    }
}
