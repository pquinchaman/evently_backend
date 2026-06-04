import { GuestAgeGroup } from '../../../domain/enums/guest-age-group.enum';
import { EventType } from '../../../domain/enums/event-type.enum';
import { RsvpStatus } from '../../../domain/enums/rsvp-status.enum';

/**
 * Resultado del caso de uso de consulta de invitación pública.
 * Contrato de aplicación desacoplado de la representación HTTP.
 */
export interface GetPublicInviteResult {
    event: {
        title: string;
        type: EventType;
        startsAt: string;
        timeZone: string;
        venueName: string | null;
        venueAddress: string | null;
        workspaceName: string;
        workspaceLogoUrl: string | null;
    };
    invitationGroup: {
        code: string;
        label: string | null;
        companionLimit: number;
        rsvp: {
            status: RsvpStatus;
            confirmedGuestCount: number;
            confirmedCompanions: number;
            confirmedAt: string | null;
        };
        guests: {
            id: string;
            fullName: string;
            ageGroup: GuestAgeGroup;
            isGroupContact: boolean;
            isAttending: boolean | null;
        }[];
    };
}
