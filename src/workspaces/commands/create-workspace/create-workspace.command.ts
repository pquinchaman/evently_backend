import { WorkspaceType } from '../../../domain/enums/workspace-type.enum';

export interface CreateWorkspaceCommandPayload {
    ownerId: string;
    name: string;
    type: WorkspaceType;
    contactEmail?: string;
}

export class CreateWorkspaceCommand {
    constructor(public readonly payload: Readonly<CreateWorkspaceCommandPayload>) {}
}
