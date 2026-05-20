import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { RsvpStatus } from '../../../domain/enums/rsvp-status.enum';
import { GetRsvpEventDetailQuery } from './get-rsvp-event-detail.query';
import { RsvpEventDetailItem } from '../../http/responses/rsvp-overview.response.dto';

@Injectable()
@QueryHandler(GetRsvpEventDetailQuery)
export class GetRsvpEventDetailHandler
    implements IQueryHandler<GetRsvpEventDetailQuery, RsvpEventDetailItem>
{
    constructor(
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
    ) {}

    async execute(query: GetRsvpEventDetailQuery): Promise<RsvpEventDetailItem> {
        const { eventId, ownerId } = query;

        const event = await this.eventRepository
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
            .where('event.id = :eventId', { eventId })
            .andWhere('event.status != :archived', { archived: EventStatus.ARCHIVED })
            .orderBy('group.createdAt', 'ASC')
            .addOrderBy('guest.createdAt', 'ASC')
            .getOne();

        if (!event) {
            throw new NotFoundException(`Event with id ${eventId} not found`);
        }

        if (event.ownerId !== ownerId) {
            throw new ForbiddenException('You can only view RSVP data for your own events');
        }

        return {
            eventId:           event.id,
            eventTitle:        event.title,
            eventStartsAt:     event.startsAt.toISOString(),
            eventTimeZone:     event.timeZone,
            eventLocationName: event.locationName ?? null,
            groups: (event.invitationGroups ?? []).map((group) => ({
                groupId:                    group.id,
                invitationLabel:            group.invitationLabel,
                invitationCode:             group.invitationCode,
                openCompanionCapacity:      group.openCompanionCapacity,
                rsvpStatus:                 group.rsvp?.status ?? RsvpStatus.PENDING,
                confirmedOpenCompanionCount: group.rsvp?.confirmedOpenCompanionCount ?? 0,
                confirmedAt:                group.rsvp?.confirmedAt?.toISOString() ?? null,
                guests: (group.guests ?? []).map((guest) => ({
                    guestId:        guest.id,
                    fullName:       guest.fullName,
                    ageGroup:       guest.ageGroup,
                    isGroupContact: guest.isGroupContact,
                    willAttend:     guest.willAttend,
                })),
            })),
        };
    }
}
