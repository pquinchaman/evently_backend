import { Injectable } from '@nestjs/common';
import { QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { FindOptionsRelations, Repository } from 'typeorm';
import { FindOneEntityHandler } from '../../../shared/cqrs/queries/handlers/find-one-entity.handler';
import { WorkspaceMemberInvitationEntity } from '../../../domain/entities/workspace-member-invitation.entity';
import { FindWorkspaceInvitationByTokenQuery } from './find-workspace-invitation-by-token.query';

@Injectable()
@QueryHandler(FindWorkspaceInvitationByTokenQuery)
export class FindWorkspaceInvitationByTokenHandler extends FindOneEntityHandler<
    WorkspaceMemberInvitationEntity,
    FindWorkspaceInvitationByTokenQuery
> {
    constructor(
        @InjectRepository(WorkspaceMemberInvitationEntity)
        repository: Repository<WorkspaceMemberInvitationEntity>,
    ) {
        super(repository);
    }

    protected override defaultRelations(): FindOptionsRelations<WorkspaceMemberInvitationEntity> {
        return { workspace: true, invitedBy: true };
    }
}
