import { InvitationGroupEntity } from '../../domain/entities/invitation-group.entity';
import { RsvpStatus } from '../../domain/enums/rsvp-status.enum';
import { GetPublicInviteResult } from '../queries/get-public-invite/get-public-invite.result';

export function toPublicInviteResult(group: InvitationGroupEntity): GetPublicInviteResult {
    return {
        event: {
            title:            group.event.title,
            type:             group.event.type,
            startsAt:         group.event.startsAt.toISOString(),
            timeZone:         group.event.timeZone,
            venueName:        group.event.venueName ?? null,
            venueAddress:     group.event.venueAddress ?? null,
            workspaceName:    group.event.workspace.name,
            workspaceLogoUrl: group.event.workspace.logoUrl ?? null,
        },
        invitationGroup: {
            code:           group.code,
            label:          group.label ?? null,
            companionLimit: group.companionLimit,
            rsvp: {
                status:                     group.rsvp?.status ?? RsvpStatus.PENDING,
                confirmedGuestCount:         group.rsvp?.confirmedGuestCount ?? 0,
                confirmedCompanions: group.rsvp?.confirmedCompanions ?? 0,
                confirmedAt:                group.rsvp?.confirmedAt?.toISOString() ?? null,
            },
            guests: (group.guests ?? []).map((g) => ({
                id:             g.id,
                fullName:       g.fullName,
                ageGroup:       g.ageGroup,
                isGroupContact: g.isGroupContact,
                isAttending:    g.isAttending,
            })),
        },
    };
}
