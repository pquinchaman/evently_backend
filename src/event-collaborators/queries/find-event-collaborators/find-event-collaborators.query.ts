import { FindManyEntityQueryLike } from '../../../shared/cqrs';
import { EventCollaboratorEntity } from '../../../domain/entities/event-collaborator.entity';

export interface FindEventCollaboratorsQueryPayload {
    eventId: string;
}

export class FindEventCollaboratorsQuery implements FindManyEntityQueryLike<EventCollaboratorEntity> {
    readonly where: { eventId: string };

    constructor(public readonly payload: Readonly<FindEventCollaboratorsQueryPayload>) {
        this.where = { eventId: payload.eventId };
    }
}
