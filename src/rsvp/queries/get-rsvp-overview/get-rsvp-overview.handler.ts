import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { RsvpStatus } from '../../../domain/enums/rsvp-status.enum';
import { GetRsvpOverviewQuery } from './get-rsvp-overview.query';
import { RsvpOverviewEventItem } from '../../http/responses/rsvp-overview.response.dto';

@Injectable()
@QueryHandler(GetRsvpOverviewQuery)
export class GetRsvpOverviewHandler
    implements IQueryHandler<GetRsvpOverviewQuery, RsvpOverviewEventItem[]>
{
    constructor(
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
    ) {}

    async execute(query: GetRsvpOverviewQuery): Promise<RsvpOverviewEventItem[]> {
        const { ownerId } = query;

        const events = await this.eventRepository
            .createQueryBuilder('event')
            .leftJoinAndSelect(
                'event.invitationGroups',
                'group',
                'group.archived_at IS NULL',
            )
            .leftJoinAndSelect(
                'group.guests',
                'guest',
                'guest.removed_at IS NULL',
            )
            .leftJoinAndSelect('group.rsvp', 'rsvp')
            .where('event.ownerId = :ownerId', { ownerId })
            .andWhere('event.status != :archived', { archived: EventStatus.ARCHIVED })
            .andWhere('event.rsvpEnabled = :enabled', { enabled: true })
            .orderBy('event.startsAt', 'DESC')
            .addOrderBy('group.createdAt', 'ASC')
            .addOrderBy('guest.createdAt', 'ASC')
            .getMany();

        return events
            .filter((e) => e.invitationGroups?.length > 0)
            .map((event) => ({
                eventId: event.id,
                eventTitle: event.title,
                eventStartsAt: event.startsAt.toISOString(),
                eventTimeZone: event.timeZone,
                eventLocationName: event.locationName ?? null,
                groups: (event.invitationGroups ?? []).map((group) => ({
                    groupId: group.id,
                    invitationLabel: group.invitationLabel,
                    invitationCode: group.invitationCode,
                    openCompanionCapacity: group.openCompanionCapacity,
                    rsvpStatus: group.rsvp?.status ?? RsvpStatus.PENDING,
                    confirmedOpenCompanionCount:
                        group.rsvp?.confirmedOpenCompanionCount ?? 0,
                    confirmedAt: group.rsvp?.confirmedAt?.toISOString() ?? null,
                    guests: (group.guests ?? []).map((guest) => ({
                        guestId: guest.id,
                        fullName: guest.fullName,
                        ageGroup: guest.ageGroup,
                        isGroupContact: guest.isGroupContact,
                        willAttend: guest.willAttend,
                    })),
                })),
            }));
    }
}
