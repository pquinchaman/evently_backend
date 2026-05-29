export interface CreateWorkspaceCommandPayload {
    ownerId: string;
    name: string;
    slug: string;
    type: 'personal' | 'team';
    contactEmail?: string;
}

export class CreateWorkspaceCommand {
    constructor(public readonly payload: Readonly<CreateWorkspaceCommandPayload>) {}
}
