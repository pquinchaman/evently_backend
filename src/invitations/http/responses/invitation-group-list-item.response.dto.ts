import { Expose, Transform } from 'class-transformer';
import { toIsoTimestamp } from '../../../shared/utils/date.utils';

/**
 * DTO de respuesta para un item de grupo de invitación en listados.
 * 
 * Versión simplificada optimizada para listados que incluye solo
 * la información esencial para renderizar la lista de grupos.
 */
export class InvitationGroupListItemResponseDto {
    @Expose()
    id: string;

    @Expose()
    eventId: string;

    @Expose()
    invitationCode: string;

    @Expose()
    invitationLabel: string | null;

    @Expose()
    openCompanionCapacity: number;

    /**
     * Nombre del guest principal del grupo
     */
    @Expose()
    @Transform(({ obj }) => {
        if (!obj.guests || obj.guests.length === 0) return null;
        const primaryGuest = obj.guests.find((g: any) => g.isGroupContact);
        return primaryGuest?.fullName || obj.guests[0]?.fullName || null;
    })
    primaryGuestName: string | null;

    /**
     * Estado actual del RSVP del grupo
     */
    @Expose()
    @Transform(({ obj }) => {
        return obj.rsvp?.status || 'pending';
    })
    rsvpStatus: string;

    /**
     * Total de invitados nominales en el grupo
     */
    @Expose()
    @Transform(({ obj }) => {
        if (!obj.guests) return 0;
        return obj.guests.filter((g: any) => !g.removedAt).length;
    })
    guestCount: number;

    @Expose()
    @Transform(toIsoTimestamp)
    createdAt: string;
}
