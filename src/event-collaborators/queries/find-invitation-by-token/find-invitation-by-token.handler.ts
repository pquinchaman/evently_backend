import { Injectable } from '@nestjs/common';
import { QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsRelations, Repository } from 'typeorm';
import { FindOneEntityHandler } from '../../../shared/cqrs/queries/handlers/find-one-entity.handler';
import { EventCollaboratorInvitationEntity } from '../../../domain/entities/event-collaborator-invitation.entity';
import { FindInvitationByTokenQuery } from './find-invitation-by-token.query';

@Injectable()
@QueryHandler(FindInvitationByTokenQuery)
export class FindInvitationByTokenHandler extends FindOneEntityHandler<
    EventCollaboratorInvitationEntity,
    FindInvitationByTokenQuery
> {
    constructor(
        @InjectRepository(EventCollaboratorInvitationEntity)
        repository: Repository<EventCollaboratorInvitationEntity>,
    ) {
        super(repository);
    }

    protected override defaultRelations(): FindOptionsRelations<EventCollaboratorInvitationEntity> {
        return { event: { workspace: true }, invitedBy: true };
    }
}
