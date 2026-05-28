export interface PromoteGuestToContactCommandPayload {
    guestId: string;
    workspaceId: string;
    actorUserId: string;
    /**
     * Nombre legible del usuario que promueve al invitado.
     * Se denormaliza en `event_activity.actor_label`.
     */
    actorLabel: string;
}

export class PromoteGuestToContactCommand {
    constructor(
        public readonly payload: Readonly<PromoteGuestToContactCommandPayload>,
    ) {}
}
