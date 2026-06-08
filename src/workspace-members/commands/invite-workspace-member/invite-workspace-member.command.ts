import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';

export interface InviteWorkspaceMemberCommandPayload {
    workspaceId: string;
    actorId: string;
    actorLabel: string;
    invitedEmail: string;
    role: WorkspaceMemberRole;
}

export class InviteWorkspaceMemberCommand {
    constructor(public readonly payload: Readonly<InviteWorkspaceMemberCommandPayload>) {}
}
