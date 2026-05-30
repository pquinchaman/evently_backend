import { WorkspaceAction } from '../enums/workspace-action.enum';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';

export class WorkspacePermissionPolicy {
    static memberCan(role: WorkspaceMemberRole, action: WorkspaceAction): boolean {
        switch (role) {
            case WorkspaceMemberRole.OWNER:
                return true;
            case WorkspaceMemberRole.ADMIN:
                return [
                    WorkspaceAction.VIEW,
                    WorkspaceAction.MANAGE_MEMBERS,
                    WorkspaceAction.MANAGE_EVENTS,
                    WorkspaceAction.UPDATE_SETTINGS,
                ].includes(action);
            case WorkspaceMemberRole.ORGANIZER:
                return [WorkspaceAction.VIEW, WorkspaceAction.MANAGE_EVENTS].includes(action);
            case WorkspaceMemberRole.VIEWER:
            case WorkspaceMemberRole.CLIENT:
                return action === WorkspaceAction.VIEW;
            default:
                return false;
        }
    }
}
