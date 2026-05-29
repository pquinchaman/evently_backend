import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { FindWorkspaceQuery } from './find-workspace.query';

@Injectable()
@QueryHandler(FindWorkspaceQuery)
export class FindWorkspaceHandler implements IQueryHandler<FindWorkspaceQuery, WorkspaceEntity | null> {
    constructor(
        @InjectRepository(WorkspaceEntity)
        private readonly repository: Repository<WorkspaceEntity>,
    ) {}

    async execute(query: FindWorkspaceQuery): Promise<WorkspaceEntity | null> {
        return this.repository.findOne({ where: query.payload.where });
    }
}
