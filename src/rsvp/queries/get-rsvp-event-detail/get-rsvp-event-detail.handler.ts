import { Injectable, NotFoundException } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { RsvpStatus } from '../../../domain/enums/rsvp-status.enum';
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';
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
        private readonly eventAccess: EventAccessService,
    ) {}

    async execute(query: GetRsvpEventDetailQuery): Promise<RsvpEventDetailItem> {
        const { eventId, workspaceId, userId } = query;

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

        await this.eventAccess.authorize({
            userId,
            event,
            action: EventAction.VIEW,
            activeWorkspaceId: workspaceId,
        });

        return {
            eventId:           event.id,
            eventTitle:        event.title,
            eventStartsAt:     event.startsAt.toISOString(),
            eventTimeZone:     event.timeZone,
            eventLocationName: event.venueName ?? null,
            groups: (event.invitationGroups ?? []).map((group) => ({
                groupId:                    group.id,
                label:          group.label,
                code:           group.code,
                companionLimit: group.companionLimit,
                rsvpStatus:                 group.rsvp?.status ?? RsvpStatus.PENDING,
                confirmedCompanions: group.rsvp?.confirmedCompanions ?? 0,
                confirmedAt:                group.rsvp?.confirmedAt?.toISOString() ?? null,
                guests: (group.guests ?? []).map((guest) => ({
                    guestId:        guest.id,
                    fullName:       guest.fullName,
                    ageGroup:       guest.ageGroup,
                    isGroupContact: guest.isGroupContact,
                    isAttending:    guest.isAttending,
                })),
            })),
        };
    }
}
