import { GoneException, Injectable, NotFoundException } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InvitationGroupEntity } from '../../../domain/entities/invitation-group.entity';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { GetPublicInviteQuery } from './get-public-invite.query';
import { GetPublicInviteResult } from './get-public-invite.result';
import { toPublicInviteResult } from '../../mappers/public-invite.mapper';

@Injectable()
@QueryHandler(GetPublicInviteQuery)
export class GetPublicInviteHandler
    implements IQueryHandler<GetPublicInviteQuery, GetPublicInviteResult>
{
    constructor(
        @InjectRepository(InvitationGroupEntity)
        private readonly groupRepository: Repository<InvitationGroupEntity>,
    ) {}

    async execute(query: GetPublicInviteQuery): Promise<GetPublicInviteResult> {
        const { invitationCode } = query;

        const group = await this.groupRepository
            .createQueryBuilder('grp')
            .leftJoinAndSelect('grp.event', 'event')
            .leftJoinAndSelect('event.workspace', 'workspace')
            .leftJoinAndSelect('grp.guests', 'guest', 'guest.removed_at IS NULL')
            .leftJoinAndSelect('grp.rsvp', 'rsvp')
            .where('grp.code = :invitationCode', { invitationCode })
            .andWhere('grp.archived_at IS NULL')
            .orderBy('guest.created_at', 'ASC')
            .getOne();

        if (!group) {
            throw new NotFoundException('Invitación no encontrada');
        }

        if (group.event.status !== EventStatus.PUBLISHED) {
            throw new GoneException('El evento aún no está disponible');
        }

        if (!group.event.canRsvp) {
            throw new GoneException('Las confirmaciones están cerradas');
        }

        return toPublicInviteResult(group);
    }
}
