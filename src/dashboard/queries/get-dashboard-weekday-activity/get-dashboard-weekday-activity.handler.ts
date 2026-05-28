import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RsvpEntity } from '../../../domain/entities/rsvp.entity';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { RsvpStatus } from '../../../domain/enums/rsvp-status.enum';
import { GetDashboardWeekdayActivityQuery } from './get-dashboard-weekday-activity.query';
import {
    GetDashboardWeekdayActivityResult,
    WeekdayActivityPoint,
} from './get-dashboard-weekday-activity.result';

@Injectable()
@QueryHandler(GetDashboardWeekdayActivityQuery)
export class GetDashboardWeekdayActivityHandler
    implements IQueryHandler<GetDashboardWeekdayActivityQuery, GetDashboardWeekdayActivityResult>
{
    constructor(
        @InjectRepository(RsvpEntity)
        private readonly rsvpRepository: Repository<RsvpEntity>,
    ) {}

    async execute(query: GetDashboardWeekdayActivityQuery): Promise<GetDashboardWeekdayActivityResult> {
        const { workspaceId } = query;

        const rows = await this.rsvpRepository
            .createQueryBuilder('rsvp')
            .select('DAYOFWEEK(rsvp.confirmedAt)', 'mysqlDay')
            .addSelect('COUNT(*)', 'count')
            .innerJoin('rsvp.invitationGroup', 'group', 'group.archivedAt IS NULL')
            .innerJoin('group.event', 'event')
            .where('event.workspaceId = :workspaceId', { workspaceId })
            .andWhere('event.status != :archived', { archived: EventStatus.ARCHIVED })
            .andWhere('rsvp.status = :confirmed', { confirmed: RsvpStatus.CONFIRMED })
            .andWhere('rsvp.confirmedAt IS NOT NULL')
            .groupBy('DAYOFWEEK(rsvp.confirmedAt)')
            .getRawMany<{ mysqlDay: string; count: string }>();

        // MySQL DAYOFWEEK: 1=Sunday, 2=Monday … 7=Saturday
        // Map to Mon-based index: (mysqlDay + 5) % 7 → Mon=0 … Sun=6
        const countMap = new Map<number, number>();
        for (const row of rows) {
            const mysqlDay = Number(row.mysqlDay);
            const monBasedDay = (mysqlDay + 5) % 7;
            countMap.set(monBasedDay, Number(row.count));
        }

        const result: WeekdayActivityPoint[] = [];
        for (let day = 0; day < 7; day++) {
            result.push({ day, count: countMap.get(day) ?? 0 });
        }

        return result;
    }
}
