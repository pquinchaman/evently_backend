import { FindOneEntityQueryLike } from '../../../shared/cqrs';
import { EventCollaboratorInvitationEntity } from '../../../domain/entities/event-collaborator-invitation.entity';

export class FindInvitationByTokenQuery
    implements FindOneEntityQueryLike<EventCollaboratorInvitationEntity>
{
    readonly where: { acceptToken: string };

    constructor(token: string) {
        this.where = { acceptToken: token };
    }
}
