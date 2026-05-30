import { EventAction } from '../enums/event-action.enum';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';
import { EventCollaboratorRole } from '../../../domain/enums/event-collaborator-role.enum';

export class EventPermissionPolicy {
    static workspaceMemberCan(role: WorkspaceMemberRole, action: EventAction): boolean {
        switch (role) {
            case WorkspaceMemberRole.OWNER:
                return true;
            case WorkspaceMemberRole.ADMIN:
                return [
                    EventAction.VIEW,
                    EventAction.EDIT,
                    EventAction.PUBLISH,
                    EventAction.CANCEL,
                    EventAction.ARCHIVE,
                    EventAction.MANAGE_GUESTS,
                    EventAction.INVITE_COLLABORATOR,
                    EventAction.SHARE_EVENT,
                ].includes(action);
            case WorkspaceMemberRole.ORGANIZER:
                return [
                    EventAction.VIEW,
                    EventAction.EDIT,
                    EventAction.PUBLISH,
                    EventAction.CANCEL,
                    EventAction.MANAGE_GUESTS,
                ].includes(action);
            case WorkspaceMemberRole.VIEWER:
                return action === EventAction.VIEW;
            case WorkspaceMemberRole.CLIENT:
                return false;
            default:
                return false;
        }
    }

    static eventCollaboratorCan(role: EventCollaboratorRole, action: EventAction): boolean {
        switch (role) {
            case EventCollaboratorRole.CO_ORGANIZER:
                return [
                    EventAction.VIEW,
                    EventAction.EDIT,
                    EventAction.PUBLISH,
                    EventAction.CANCEL,
                    EventAction.MANAGE_GUESTS,
                ].includes(action);
            case EventCollaboratorRole.VIEWER:
            case EventCollaboratorRole.CLIENT:
                return action === EventAction.VIEW;
            default:
                return false;
        }
    }
}
