import { Injectable, NotFoundException } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InvitationGroupEntity } from '../../../domain/entities/invitation-group.entity';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { RsvpStatus } from '../../../domain/enums/rsvp-status.enum';
import { GetPublicInviteQuery } from './get-public-invite.query';
import { PublicInviteResponse } from '../../http/responses/public-invite.response';

@Injectable()
@QueryHandler(GetPublicInviteQuery)
export class GetPublicInviteHandler
    implements IQueryHandler<GetPublicInviteQuery, PublicInviteResponse>
{
    constructor(
        @InjectRepository(InvitationGroupEntity)
        private readonly groupRepository: Repository<InvitationGroupEntity>,
    ) {}

    async execute(query: GetPublicInviteQuery): Promise<PublicInviteResponse> {
        const { invitationCode } = query;

        const group = await this.groupRepository
            .createQueryBuilder('grp')
            .leftJoinAndSelect('grp.event', 'event')
            .leftJoinAndSelect('grp.guests', 'guest', 'guest.removed_at IS NULL')
            .leftJoinAndSelect('grp.rsvp', 'rsvp')
            .where('grp.invitation_code = :invitationCode', { invitationCode })
            .andWhere('grp.archived_at IS NULL')
            .orderBy('guest.created_at', 'ASC')
            .getOne();

        if (!group || group.event.status !== EventStatus.PUBLISHED || !group.event.rsvpEnabled) {
            throw new NotFoundException('Invitation not found');
        }

        return this.toResponse(group);
    }

    toResponse(group: InvitationGroupEntity): PublicInviteResponse {
        return {
            event: {
                title:           group.event.title,
                eventType:       group.event.eventType,
                startsAt:        group.event.startsAt.toISOString(),
                timeZone:        group.event.timeZone,
                locationName:    group.event.locationName ?? null,
                locationAddress: group.event.locationAddress ?? null,
            },
            invitationGroup: {
                invitationCode:        group.invitationCode,
                invitationLabel:       group.invitationLabel ?? null,
                openCompanionCapacity: group.openCompanionCapacity,
                rsvp: {
                    status:                      group.rsvp?.status ?? RsvpStatus.PENDING,
                    confirmedGuestCount:          group.rsvp?.confirmedGuestCount ?? 0,
                    confirmedOpenCompanionCount:  group.rsvp?.confirmedOpenCompanionCount ?? 0,
                    confirmedAt:                 group.rsvp?.confirmedAt?.toISOString() ?? null,
                },
                guests: (group.guests ?? []).map((g) => ({
                    id:             g.id,
                    fullName:       g.fullName,
                    ageGroup:       g.ageGroup,
                    isGroupContact: g.isGroupContact,
                    willAttend:     g.willAttend,
                })),
            },
        };
    }
}
