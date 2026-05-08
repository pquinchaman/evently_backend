import { EntityManager } from 'typeorm';

export interface ArchiveEventCommandPayload {
    id: string;
    ownerId: string;
}

export class ArchiveEventCommand {
    constructor(
        public readonly payload: Readonly<ArchiveEventCommandPayload>,
        public readonly entityManager?: EntityManager,
    ) {}
}
