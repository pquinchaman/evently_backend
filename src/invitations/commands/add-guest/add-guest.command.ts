import { EntityManager } from 'typeorm';
import { GuestAgeGroup } from '../../../domain/enums/guest-age-group.enum';
import { CreateEntityCommandLike } from '../../../shared/cqrs/commands/handlers/create-entity.handler';

export interface AddGuestCommandPayload {
    groupId: string;
    ownerId: string;
    fullName: string;
    ageGroup?: GuestAgeGroup;
    email?: string;
    phone?: string;
}

export class AddGuestCommand implements CreateEntityCommandLike<AddGuestCommandPayload> {
    constructor(
        public readonly payload: Readonly<AddGuestCommandPayload>,
        public readonly entityManager?: EntityManager,
    ) {}
}
