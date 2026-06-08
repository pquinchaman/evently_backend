export interface DeleteEventCommandPayload {
    id: string;
    workspaceId: string;
    actorUserId: string;
}

export class DeleteEventCommand {
    constructor(
        public readonly payload: Readonly<DeleteEventCommandPayload>,
    ) {}
}
