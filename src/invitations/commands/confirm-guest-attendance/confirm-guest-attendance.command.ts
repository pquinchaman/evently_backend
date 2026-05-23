import { EntityManager } from 'typeorm';

export interface ConfirmGuestAttendanceCommandPayload {
    guestId: string;
    ownerId: string;
    willAttend: boolean | null;
}

export class ConfirmGuestAttendanceCommand {
    constructor(
        public readonly payload: Readonly<ConfirmGuestAttendanceCommandPayload>,
        public readonly entityManager?: EntityManager,
    ) {}
}
