import { EntityManager } from 'typeorm';

export interface UpdateProfileCommandPayload {
    userId: string;
    firstName: string;
    lastName: string;
}

export class UpdateProfileCommand {
    constructor(
        public readonly payload: Readonly<UpdateProfileCommandPayload>,
        public readonly entityManager?: EntityManager,
    ) {}
}
