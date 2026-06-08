import { Injectable } from '@nestjs/common';
import { QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FindOneEntityHandler } from '../../../shared/cqrs';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { FindOneWorkspaceQuery } from './find-one-workspace.query';

@Injectable()
@QueryHandler(FindOneWorkspaceQuery)
export class FindOneWorkspaceHandler extends FindOneEntityHandler<WorkspaceEntity, FindOneWorkspaceQuery> {
    constructor(
        @InjectRepository(WorkspaceEntity)
        repository: Repository<WorkspaceEntity>,
    ) {
        super(repository);
    }
}
