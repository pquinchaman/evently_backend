import { Injectable } from '@nestjs/common';
import { WorkspaceEntity } from '../../domain/entities/workspace.entity';
import { WorkspaceType } from '../../domain/enums/workspace-type.enum';
import { WorkspaceCapabilities, WorkspaceCapabilitiesPolicy } from '../../shared/security/policies/workspace-capabilities.policy';

const NO_CAPABILITIES: WorkspaceCapabilities = {
    canManageMembers: false,
    canManageBilling: false,
    canManageRoles: false,
    canInviteGuests: false,
};

@Injectable()
export class WorkspaceCapabilitiesService {
    forUser(workspace: WorkspaceEntity, userId: string): WorkspaceCapabilities {
        if (workspace.type === WorkspaceType.PERSONAL) return NO_CAPABILITIES;
        const role = workspace.members?.find((m) => m.userId === userId)?.role ?? null;
        return WorkspaceCapabilitiesPolicy.compute(role);
    }
}
