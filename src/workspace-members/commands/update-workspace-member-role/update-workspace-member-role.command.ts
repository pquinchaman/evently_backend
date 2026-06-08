import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';

export interface UpdateWorkspaceMemberRoleCommandPayload {
    workspaceId: string;
    memberId: string;
    actorId: string;
    role: WorkspaceMemberRole;
}

export class UpdateWorkspaceMemberRoleCommand {
    constructor(public readonly payload: Readonly<UpdateWorkspaceMemberRoleCommandPayload>) {}
}
