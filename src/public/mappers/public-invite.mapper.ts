import { InvitationGroupEntity } from '../../domain/entities/invitation-group.entity';
import { RsvpStatus } from '../../domain/enums/rsvp-status.enum';
import { GetPublicInviteResult } from '../queries/get-public-invite/get-public-invite.result';

export function toPublicInviteResult(group: InvitationGroupEntity): GetPublicInviteResult {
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
                status:                     group.rsvp?.status ?? RsvpStatus.PENDING,
                confirmedGuestCount:         group.rsvp?.confirmedGuestCount ?? 0,
                confirmedOpenCompanionCount: group.rsvp?.confirmedOpenCompanionCount ?? 0,
                confirmedAt:                group.rsvp?.confirmedAt?.toISOString() ?? null,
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
