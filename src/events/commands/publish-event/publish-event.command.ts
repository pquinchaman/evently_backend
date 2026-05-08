import { EntityManager } from 'typeorm';

export interface PublishEventCommandPayload {
    id: string;
    ownerId: string;
}

export class PublishEventCommand {
    constructor(
        public readonly payload: Readonly<PublishEventCommandPayload>,
        public readonly entityManager?: EntityManager,
    ) {}
}
