import {
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEntity } from '../../../domain/entities/event.entity';
import { InvitationGroupEntity } from '../../../domain/entities/invitation-group.entity';
import { FindInvitationGroupsQuery } from './find-invitation-groups.query';

/**
 * Handler para listar los grupos de invitación de un evento.
 * 
 * Valida que el evento exista y pertenezca al usuario autenticado.
 * Retorna los grupos con relaciones cargadas para evitar N+1 queries.
 */
@Injectable()
@QueryHandler(FindInvitationGroupsQuery)
export class FindInvitationGroupsHandler
    implements IQueryHandler<FindInvitationGroupsQuery, InvitationGroupEntity[]>
{
    constructor(
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
        @InjectRepository(InvitationGroupEntity)
        private readonly invitationGroupRepository: Repository<InvitationGroupEntity>,
    ) {}

    async execute(
        query: FindInvitationGroupsQuery,
    ): Promise<InvitationGroupEntity[]> {
        const { eventId, workspaceId } = query.payload;

        // Validar que el evento existe y pertenece al usuario
        const event = await this.eventRepository.findOne({
            where: { id: eventId },
        });

        if (!event) {
            throw new NotFoundException(
                `Event with id ${eventId} not found`,
            );
        }

        if (event.workspaceId !== workspaceId) {
            throw new ForbiddenException(
                'You can only view invitation groups for your own events',
            );
        }

        // Cargar grupos con relaciones necesarias
        return this.invitationGroupRepository.find({
            where: { 
                eventId,
                archivedAt: null, // Solo grupos activos
            },
            relations: ['guests', 'rsvp'],
            order: {
                createdAt: 'DESC',
            },
        });
    }
}
