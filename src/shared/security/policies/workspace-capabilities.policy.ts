import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';
import { WorkspaceAction } from '../enums/workspace-action.enum';
import { WorkspacePermissionPolicy } from './workspace-permission.policy';

export interface WorkspaceCapabilities {
    canManageMembers: boolean;
    canManageBilling: boolean;
    canManageRoles: boolean;
    canInviteGuests: boolean;
    canViewConfirmations: boolean;
}

export class WorkspaceCapabilitiesPolicy {
    static compute(role: WorkspaceMemberRole | null): WorkspaceCapabilities {
        if (!role) {
            return {
                canManageMembers: false,
                canManageBilling: false,
                canManageRoles: false,
                canInviteGuests: false,
                canViewConfirmations: true,
            };
        }

        const can = (action: WorkspaceAction) => WorkspacePermissionPolicy.memberCan(role, action);

        return {
            // owner + admin
            canManageMembers: can(WorkspaceAction.MANAGE_MEMBERS),
            // owner only — no MANAGE_BILLING action yet; ver ADR-010
            canManageBilling: role === WorkspaceMemberRole.OWNER,
            // owner only — admin puede invitar pero no cambiar roles ni remover miembros
            canManageRoles: role === WorkspaceMemberRole.OWNER,
            // owner + admin (invitar = gestionar miembros)
            canInviteGuests: can(WorkspaceAction.MANAGE_MEMBERS),
            // todos excepto CLIENT — el cliente solo ve sus eventos asignados
            canViewConfirmations: role !== WorkspaceMemberRole.CLIENT,
        };
    }
}
