import { EventStatus } from '../../../domain/enums/event-status.enum';

export interface FindEventByShareTokenResult {
    id: string;
    title: string;
    status: EventStatus;
    startsAt: Date;
    endsAt: Date | null;
    timeZone: string;
    venueName: string | null;
    venueAddress: string | null;
    confirmedRsvpCount: number;
    pendingGroupCount: number;
    declinedGroupCount: number;
    workspaceName: string;
    workspaceLogoUrl: string | null;
    organizerMessage: string | null;
}
