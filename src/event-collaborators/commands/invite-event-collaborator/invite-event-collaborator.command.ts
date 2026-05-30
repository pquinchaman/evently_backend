import { EventCollaboratorRole } from '../../../domain/enums/event-collaborator-role.enum';

export interface InviteEventCollaboratorCommandPayload {
    eventId: string;
    recipientEmail: string;
    role: EventCollaboratorRole;
    actorUserId: string;
    actorLabel: string;
    actorWorkspaceId: string;
}

export class InviteEventCollaboratorCommand {
    constructor(public readonly payload: Readonly<InviteEventCollaboratorCommandPayload>) {}
}
