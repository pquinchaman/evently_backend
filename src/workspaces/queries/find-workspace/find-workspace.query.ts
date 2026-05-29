import { FindOptionsWhere } from 'typeorm';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';

export interface FindWorkspaceQueryPayload {
    where: FindOptionsWhere<WorkspaceEntity>;
}

export class FindWorkspaceQuery {
    constructor(public readonly payload: Readonly<FindWorkspaceQueryPayload>) {}
}
