import {
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { GuestEntity } from '../../../domain/entities/guest.entity';
import { InvitationGroupEntity } from '../../../domain/entities/invitation-group.entity';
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
    ) {}

    async execute(query: FindGroupGuestsQuery): Promise<GuestEntity[]> {
        const { groupId, workspaceId } = query.payload;

        const group = await this.invitationGroupRepository.findOne({
            where: { id: groupId, archivedAt: null },
            relations: { event: true },
        });

        if (!group) {
            throw new NotFoundException(
                `Invitation group with id ${groupId} not found`,
            );
        }

        if (group.event.workspaceId !== workspaceId) {
            throw new ForbiddenException(
                'You can only view guests of invitation groups for your own events',
            );
        }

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
