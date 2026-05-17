import { Expose, Transform } from 'class-transformer';
import { toIsoTimestamp } from '../../../shared/utils/date.utils';

export class InvitationGroupResponseDto {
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

    @Expose()
    @Transform(({ obj }) => {
        if (!obj.guests || obj.guests.length === 0) return null;
        const primary = obj.guests.find((g: any) => g.isGroupContact);
        return primary?.fullName ?? obj.guests[0]?.fullName ?? null;
    })
    primaryGuestName: string | null;

    @Expose()
    @Transform(({ obj }) => {
        if (!obj.guests || obj.guests.length === 0) return null;
        const primary = obj.guests.find((g: any) => g.isGroupContact) ?? obj.guests[0];
        if (!primary) return null;
        return {
            id: primary.id,
            fullName: primary.fullName,
            ageGroup: primary.ageGroup,
            email: primary.email ?? null,
            phone: primary.phone ?? null,
        };
    })
    primaryGuest: {
        id: string;
        fullName: string;
        ageGroup: string;
        email: string | null;
        phone: string | null;
    } | null;

    @Expose()
    @Transform(({ obj }) => obj.rsvp?.status ?? 'pending')
    rsvpStatus: string;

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
