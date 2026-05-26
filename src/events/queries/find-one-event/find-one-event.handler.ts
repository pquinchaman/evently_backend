import { Injectable } from '@nestjs/common';
import { QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FindOneEntityHandler } from '../../../shared/cqrs/queries/handlers/find-one-entity.handler';
import { EventEntity } from '../../../domain/entities/event.entity';
import { FindOneEventQuery } from './find-one-event.query';

/**
 * Handler para FindOneEventQuery.
 * Sin relaciones por defecto — el caller especifica las que necesite en la query.
 */
@Injectable()
@QueryHandler(FindOneEventQuery)
export class FindOneEventHandler extends FindOneEntityHandler<EventEntity, FindOneEventQuery> {
    constructor(
        @InjectRepository(EventEntity)
        repository: Repository<EventEntity>,
    ) {
        super(repository);
    }
}
