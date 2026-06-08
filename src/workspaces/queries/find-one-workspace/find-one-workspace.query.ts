import { FindOptionsRelations, FindOptionsWhere } from 'typeorm';
import { FindOneEntityQueryLike } from '../../../shared/cqrs';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';

export class FindOneWorkspaceQuery implements FindOneEntityQueryLike<WorkspaceEntity> {
    constructor(
        public readonly where: FindOptionsWhere<WorkspaceEntity>,
        public readonly relations?: FindOptionsRelations<WorkspaceEntity>,
    ) {}
}
