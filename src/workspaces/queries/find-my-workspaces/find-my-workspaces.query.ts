import { FindManyEntityQueryLike } from '../../../shared/cqrs';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';

export class FindMyWorkspacesQuery implements FindManyEntityQueryLike<WorkspaceEntity> {
    constructor(public readonly where: { members: { userId: string } }) {}
}
