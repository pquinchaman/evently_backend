import { Injectable } from '@nestjs/common';
import { QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsRelations, FindOptionsOrder, Repository } from 'typeorm';
import { FindManyEntityHandler } from '../../../shared/cqrs';
import { EventCollaboratorEntity } from '../../../domain/entities/event-collaborator.entity';
import { FindEventCollaboratorsQuery } from './find-event-collaborators.query';

@Injectable()
@QueryHandler(FindEventCollaboratorsQuery)
export class FindEventCollaboratorsHandler extends FindManyEntityHandler<
    EventCollaboratorEntity,
    FindEventCollaboratorsQuery
> {
    constructor(
        @InjectRepository(EventCollaboratorEntity)
        repository: Repository<EventCollaboratorEntity>,
    ) {
        super(repository);
    }

    protected override buildDefaultRelations(): FindOptionsRelations<EventCollaboratorEntity> {
        return { user: true };
    }

    protected override buildDefaultOrder(): FindOptionsOrder<EventCollaboratorEntity> {
        return { createdAt: 'ASC' };
    }
}
