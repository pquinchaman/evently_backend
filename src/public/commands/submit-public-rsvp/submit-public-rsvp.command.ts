import { RsvpStatus } from '../../../domain/enums/rsvp-status.enum';

export interface GuestAttendancePayload {
    guestId: string;
    isAttending: boolean;
}

export interface SubmitPublicRsvpCommandPayload {
    invitationCode: string;
    status: RsvpStatus.CONFIRMED | RsvpStatus.DECLINED;
    confirmedCompanions: number;
    guestAttendance: GuestAttendancePayload[];
}

export class SubmitPublicRsvpCommand {
    constructor(
        public readonly payload: Readonly<SubmitPublicRsvpCommandPayload>,
    ) {}
}
