export interface ConfirmGuestAttendanceCommandPayload {
    guestId: string;
    ownerId: string;
    willAttend: boolean | null;
}

export class ConfirmGuestAttendanceCommand {
    constructor(
        public readonly payload: Readonly<ConfirmGuestAttendanceCommandPayload>,
    ) {}
}
