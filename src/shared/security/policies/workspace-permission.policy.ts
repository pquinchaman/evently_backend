import { WorkspaceAction } from '../enums/workspace-action.enum';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';

// Matriz de permisos estática (ver ADR-009).
// Para agregar un rol: añadir entrada en la matriz.
// Para agregar una acción: añadir el valor al enum WorkspaceAction y a cada fila que corresponda.
// Si en el futuro se requiere configuración por workspace/organización, reemplazar esta matriz
// por una consulta a la tabla `role_permissions` — los callers (WorkspaceAccessService) no cambian.

const WORKSPACE_MEMBER_PERMISSIONS: Record<WorkspaceMemberRole, WorkspaceAction[]> = {
    [WorkspaceMemberRole.OWNER]:     Object.values(WorkspaceAction),
    [WorkspaceMemberRole.ADMIN]:     [WorkspaceAction.VIEW, WorkspaceAction.MANAGE_MEMBERS, WorkspaceAction.MANAGE_EVENTS, WorkspaceAction.UPDATE_SETTINGS],
    [WorkspaceMemberRole.ORGANIZER]: [WorkspaceAction.VIEW, WorkspaceAction.MANAGE_EVENTS],
    [WorkspaceMemberRole.VIEWER]:    [WorkspaceAction.VIEW],
    [WorkspaceMemberRole.CLIENT]:    [WorkspaceAction.VIEW],
};

export class WorkspacePermissionPolicy {
    static memberCan(role: WorkspaceMemberRole, action: WorkspaceAction): boolean {
        return WORKSPACE_MEMBER_PERMISSIONS[role]?.includes(action) ?? false;
    }
}
