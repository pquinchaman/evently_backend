export interface GetEventTimelineQueryPayload {
    eventId: string;
    actorId: string;
    workspaceId: string;
    /** Cursor opaco devuelto por la página anterior. `undefined` → primera página. */
    cursor?: string;
    /** Tamaño de página. El handler aplica un default y un cap máximo. */
    limit?: number;
}

export class GetEventTimelineQuery {
    constructor(
        public readonly payload: Readonly<GetEventTimelineQueryPayload>,
    ) {}
}
