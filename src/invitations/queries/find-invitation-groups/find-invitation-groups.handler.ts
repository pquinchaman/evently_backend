import { Injectable, NotFoundException } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEntity } from '../../../domain/entities/event.entity';
import { InvitationGroupEntity } from '../../../domain/entities/invitation-group.entity';
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';
import { FindInvitationGroupsQuery } from './find-invitation-groups.query';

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
        private readonly eventAccess: EventAccessService,
    ) {}

    async execute(
        query: FindInvitationGroupsQuery,
    ): Promise<InvitationGroupEntity[]> {
        const { eventId, userId, workspaceId } = query.payload;

        const event = await this.eventRepository.findOne({
            where: { id: eventId },
        });

        if (!event) {
            throw new NotFoundException(`Event with id ${eventId} not found`);
        }

        await this.eventAccess.authorize({ userId, event, action: EventAction.VIEW, activeWorkspaceId: workspaceId });

        return this.invitationGroupRepository.find({
            where: { eventId, archivedAt: null },
            relations: ['guests', 'rsvp'],
            order: { createdAt: 'DESC' },
        });
    }
}
