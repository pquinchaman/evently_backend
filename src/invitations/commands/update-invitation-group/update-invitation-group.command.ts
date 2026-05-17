import { EntityManager } from 'typeorm';

export interface UpdateInvitationGroupCommandPayload {
    id: string;
    ownerId: string;
    invitationLabel?: string | null;
    openCompanionCapacity?: number;
}

export class UpdateInvitationGroupCommand {
    constructor(
        public readonly payload: Readonly<UpdateInvitationGroupCommandPayload>,
        public readonly entityManager?: EntityManager,
    ) {}
}
