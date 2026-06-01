import {
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventCollaboratorEntity } from '../../../domain/entities/event-collaborator.entity';
import { InvitationGroupEntity } from '../../../domain/entities/invitation-group.entity';
import { FindInvitationGroupsQuery } from './find-invitation-groups.query';

@Injectable()
@QueryHandler(FindInvitationGroupsQuery)
export class FindInvitationGroupsHandler
    implements IQueryHandler<FindInvitationGroupsQuery, InvitationGroupEntity[]>
{
    constructor(
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
        @InjectRepository(EventCollaboratorEntity)
        private readonly collaboratorRepository: Repository<EventCollaboratorEntity>,
        @InjectRepository(InvitationGroupEntity)
        private readonly invitationGroupRepository: Repository<InvitationGroupEntity>,
    ) {}

    async execute(
        query: FindInvitationGroupsQuery,
    ): Promise<InvitationGroupEntity[]> {
        const { eventId, workspaceId, userId } = query.payload;

        const event = await this.eventRepository.findOne({
            where: { id: eventId },
        });

        if (!event) {
            throw new NotFoundException(
                `Event with id ${eventId} not found`,
            );
        }

        const isOwner = event.workspaceId === workspaceId;

        if (!isOwner) {
            const isCollaborator = await this.collaboratorRepository.existsBy({
                eventId,
                userId,
                deletedAt: null,
            });

            if (!isCollaborator) {
                throw new ForbiddenException(
                    'You can only view invitation groups for your own events',
                );
            }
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
