import { EventAction } from '../enums/event-action.enum';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';
import { EventCollaboratorRole } from '../../../domain/enums/event-collaborator-role.enum';

// Matriz de permisos estática (ver ADR-009).
// Para agregar un rol: añadir entrada en la matriz.
// Para agregar una acción: añadir el valor al enum EventAction y a cada fila que corresponda.
// Si en el futuro se requiere configuración por workspace, reemplazar estas matrices
// por una consulta a la tabla `role_permissions` — los callers (EventAccessService) no cambian.

const WORKSPACE_MEMBER_EVENT_PERMISSIONS: Record<WorkspaceMemberRole, EventAction[]> = {
    [WorkspaceMemberRole.OWNER]:     Object.values(EventAction),
    [WorkspaceMemberRole.ADMIN]:     [EventAction.VIEW, EventAction.EDIT, EventAction.PUBLISH, EventAction.CANCEL, EventAction.ARCHIVE, EventAction.MANAGE_GUESTS, EventAction.INVITE_COLLABORATOR, EventAction.SHARE_EVENT],
    [WorkspaceMemberRole.ORGANIZER]: [EventAction.VIEW, EventAction.EDIT, EventAction.PUBLISH, EventAction.CANCEL, EventAction.MANAGE_GUESTS],
    [WorkspaceMemberRole.VIEWER]:    [EventAction.VIEW],
    [WorkspaceMemberRole.CLIENT]:    [],
};

const EVENT_COLLABORATOR_PERMISSIONS: Record<EventCollaboratorRole, EventAction[]> = {
    [EventCollaboratorRole.CO_ORGANIZER]: [EventAction.VIEW, EventAction.EDIT, EventAction.PUBLISH, EventAction.CANCEL, EventAction.MANAGE_GUESTS],
    [EventCollaboratorRole.VIEWER]:       [EventAction.VIEW],
    [EventCollaboratorRole.CLIENT]:       [EventAction.VIEW],
};

export class EventPermissionPolicy {
    static workspaceMemberCan(role: WorkspaceMemberRole, action: EventAction): boolean {
        return WORKSPACE_MEMBER_EVENT_PERMISSIONS[role]?.includes(action) ?? false;
    }

    static eventCollaboratorCan(role: EventCollaboratorRole, action: EventAction): boolean {
        return EVENT_COLLABORATOR_PERMISSIONS[role]?.includes(action) ?? false;
    }
}
