import { Injectable } from '@nestjs/common';
import { QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, FindOptionsRelations } from 'typeorm';
import { FindOneEntityHandler } from '../../../shared/cqrs/queries/handlers/find-one-entity.handler';
import { EventEntity } from '../../../domain/entities/event.entity';
import { FindOneEventQuery } from './find-one-event.query';

/**
 * Handler para FindOneEventQuery.
 *
 * Busca un único evento usando el handler genérico base.
 * Configura relaciones por defecto si no se especifican en la query.
 */
@Injectable()
@QueryHandler(FindOneEventQuery)
export class FindOneEventHandler extends FindOneEntityHandler<
    EventEntity,
    FindOneEventQuery
> {
    constructor(
        @InjectRepository(EventEntity)
        repository: Repository<EventEntity>,
    ) {
        super(repository);
    }

    /**
     * Define las relaciones por defecto para cargar con el evento.
     * Estas se usan cuando la query no especifica relaciones explícitas.
     *
     * Por ahora, no cargamos relaciones por defecto para mantener el payload ligero.
     * El controller puede especificar relaciones explícitamente según el caso de uso.
     */
    protected buildDefaultRelations():
        | FindOptionsRelations<EventEntity>
        | undefined {
        return undefined;
    }
}
