import { EntityManager } from 'typeorm';
import { GuestAgeGroup } from '../../../domain/enums/guest-age-group.enum';

export interface UpdateGuestCommandPayload {
    id: string;
    ownerId: string;
    fullName?: string;
    ageGroup?: GuestAgeGroup;
    email?: string | null;
    phone?: string | null;
}

export class UpdateGuestCommand {
    constructor(
        public readonly payload: Readonly<UpdateGuestCommandPayload>,
        public readonly entityManager?: EntityManager,
    ) {}
}
