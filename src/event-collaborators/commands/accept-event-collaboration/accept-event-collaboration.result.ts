import { EventCollaboratorRole } from '../../../domain/enums/event-collaborator-role.enum';

export interface AcceptEventCollaborationResult {
    collaboratorId: string;
    eventId: string;
    userId: string;
    role: EventCollaboratorRole;
}
