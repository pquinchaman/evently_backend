import { EventStatus } from '../../../domain/enums/event-status.enum';

export interface FindEventByPortalTokenResult {
    id: string;
    title: string;
    status: EventStatus;
    startsAt: Date;
    endsAt: Date | null;
    timeZone: string;
    venueName: string | null;
    venueAddress: string | null;
    confirmedRsvpCount: number;
}
