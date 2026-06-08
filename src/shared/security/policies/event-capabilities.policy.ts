import { EventAction } from '../enums/event-action.enum';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';
import { EventCollaboratorRole } from '../../../domain/enums/event-collaborator-role.enum';
import { EventPermissionPolicy } from './event-permission.policy';

export interface EventCapabilities {
    canEdit: boolean;
    canInviteCollaborator: boolean;
    canDelete: boolean;
}

export class EventCapabilitiesPolicy {
    static fromWorkspaceMember(role: WorkspaceMemberRole): EventCapabilities {
        const can = (action: EventAction) => EventPermissionPolicy.workspaceMemberCan(role, action);
        return {
            canEdit: can(EventAction.EDIT),
            canInviteCollaborator: can(EventAction.INVITE_COLLABORATOR),
            canDelete: can(EventAction.DELETE),
        };
    }

    static fromCollaborator(role: EventCollaboratorRole): EventCapabilities {
        const can = (action: EventAction) => EventPermissionPolicy.eventCollaboratorCan(role, action);
        return {
            canEdit: can(EventAction.EDIT),
            canInviteCollaborator: false,
            canDelete: false,
        };
    }

    static owner(): EventCapabilities {
        return { canEdit: true, canInviteCollaborator: true, canDelete: true };
    }

    static none(): EventCapabilities {
        return { canEdit: false, canInviteCollaborator: false, canDelete: false };
    }
}
