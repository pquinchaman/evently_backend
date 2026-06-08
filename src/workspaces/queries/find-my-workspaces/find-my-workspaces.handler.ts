import { Injectable } from '@nestjs/common';
import { QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsOrder, FindOptionsRelations, Repository } from 'typeorm';
import { FindManyEntityHandler } from '../../../shared/cqrs';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { FindMyWorkspacesQuery } from './find-my-workspaces.query';

@Injectable()
@QueryHandler(FindMyWorkspacesQuery)
export class FindMyWorkspacesHandler extends FindManyEntityHandler<WorkspaceEntity, FindMyWorkspacesQuery> {
    constructor(
        @InjectRepository(WorkspaceEntity)
        repository: Repository<WorkspaceEntity>,
    ) {
        super(repository);
    }

    protected override buildDefaultRelations(): FindOptionsRelations<WorkspaceEntity> {
        return { members: true };
    }

    protected override buildDefaultOrder(): FindOptionsOrder<WorkspaceEntity> {
        return { createdAt: 'ASC' };
    }
}
