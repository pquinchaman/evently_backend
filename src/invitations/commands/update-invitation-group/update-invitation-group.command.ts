import { EntityManager } from 'typeorm';

export interface UpdateInvitationGroupCommandPayload {
    id: string;
    workspaceId: string;
    actorUserId: string;
    label?: string | null;
    companionLimit?: number;
    /**
     * Nombre legible del usuario que ejecuta el update.
     * Se denormaliza en `event_activity.actor_label`.
     */
    actorLabel: string;
}

export class UpdateInvitationGroupCommand {
    constructor(
        public readonly payload: Readonly<UpdateInvitationGroupCommandPayload>,
        public readonly entityManager?: EntityManager,
    ) {}
}
