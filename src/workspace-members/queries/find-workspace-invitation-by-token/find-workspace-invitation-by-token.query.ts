import { FindOneEntityQueryLike } from '../../../shared/cqrs';
import { WorkspaceMemberInvitationEntity } from '../../../domain/entities/workspace-member-invitation.entity';

export class FindWorkspaceInvitationByTokenQuery
    implements FindOneEntityQueryLike<WorkspaceMemberInvitationEntity>
{
    readonly where: { acceptToken: string };

    constructor(token: string) {
        this.where = { acceptToken: token };
    }
}
