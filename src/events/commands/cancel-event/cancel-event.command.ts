import { EntityManager } from 'typeorm';

export interface CancelEventCommandPayload {
    id: string;
    ownerId: string;
}

export class CancelEventCommand {
    constructor(
        public readonly payload: Readonly<CancelEventCommandPayload>,
        public readonly entityManager?: EntityManager,
    ) {}
}
