import { Injectable } from '@nestjs/common';
import { WorkspaceEntity } from '../../domain/entities/workspace.entity';
import { WorkspaceType } from '../../domain/enums/workspace-type.enum';
import { WorkspaceMemberRole } from '../../domain/enums/workspace-member-role.enum';
import { WorkspaceCapabilities, WorkspaceCapabilitiesPolicy } from '../../shared/security/policies/workspace-capabilities.policy';

export interface WorkspaceViewer {
    role: WorkspaceMemberRole | null;
    capabilities: WorkspaceCapabilities;
}

const NO_CAPABILITIES: WorkspaceCapabilities = {
    canManageMembers: false,
    canManageBilling: false,
    canManageRoles: false,
    canInviteGuests: false,
    canViewConfirmations: false,
};

@Injectable()
export class WorkspaceCapabilitiesService {
    viewerForUser(workspace: WorkspaceEntity, userId: string): WorkspaceViewer {
        if (workspace.type === WorkspaceType.PERSONAL) {
            return { role: null, capabilities: NO_CAPABILITIES };
        }
        const role = workspace.members?.find((m) => m.userId === userId)?.role ?? null;
        return { role, capabilities: WorkspaceCapabilitiesPolicy.compute(role) };
    }
}
