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
        eventType: EventType;
        startsAt: string;
        timeZone: string;
        locationName: string | null;
        locationAddress: string | null;
    };
    invitationGroup: {
        invitationCode: string;
        invitationLabel: string | null;
        openCompanionCapacity: number;
        rsvp: {
            status: RsvpStatus;
            confirmedGuestCount: number;
            confirmedOpenCompanionCount: number;
            confirmedAt: string | null;
        };
        guests: {
            id: string;
            fullName: string;
            ageGroup: GuestAgeGroup;
            isGroupContact: boolean;
            willAttend: boolean | null;
        }[];
    };
}
