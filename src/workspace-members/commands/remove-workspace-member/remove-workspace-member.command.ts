import { RemoveWorkspaceMemberStrategy } from '../../../domain/enums/remove-workspace-member-strategy.enum';

export interface RemoveWorkspaceMemberCommandPayload {
    workspaceId: string;
    memberId: string;
    actorId: string;
    strategy: RemoveWorkspaceMemberStrategy;
}

export class RemoveWorkspaceMemberCommand {
    constructor(public readonly payload: Readonly<RemoveWorkspaceMemberCommandPayload>) {}
}
