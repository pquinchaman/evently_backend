import { Injectable, NotFoundException } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { GuestEntity } from '../../../domain/entities/guest.entity';
import { InvitationGroupEntity } from '../../../domain/entities/invitation-group.entity';
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';
import { FindGroupGuestsQuery } from './find-group-guests.query';

@Injectable()
@QueryHandler(FindGroupGuestsQuery)
export class FindGroupGuestsHandler
    implements IQueryHandler<FindGroupGuestsQuery, GuestEntity[]>
{
    constructor(
        @InjectRepository(InvitationGroupEntity)
        private readonly invitationGroupRepository: Repository<InvitationGroupEntity>,
        @InjectRepository(GuestEntity)
        private readonly guestRepository: Repository<GuestEntity>,
        private readonly eventAccess: EventAccessService,
    ) {}

    async execute(query: FindGroupGuestsQuery): Promise<GuestEntity[]> {
        const { groupId, userId, workspaceId } = query.payload;

        const group = await this.invitationGroupRepository.findOne({
            where: { id: groupId, archivedAt: null },
            relations: { event: true },
        });

        if (!group) {
            throw new NotFoundException(
                `Invitation group with id ${groupId} not found`,
            );
        }

        await this.eventAccess.authorize({ userId, event: group.event, action: EventAction.VIEW, activeWorkspaceId: workspaceId });

        return this.guestRepository.find({
            where: {
                invitationGroupId: groupId,
                removedAt: IsNull(),
            },
            order: {
                isGroupContact: 'DESC',
                createdAt: 'ASC',
            },
        });
    }
}
