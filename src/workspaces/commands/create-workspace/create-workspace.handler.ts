import { Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { WorkspaceMemberEntity } from '../../../domain/entities/workspace-member.entity';
import { WorkspaceType } from '../../../domain/enums/workspace-type.enum';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';
import { CreateWorkspaceCommand } from './create-workspace.command';

@Injectable()
@CommandHandler(CreateWorkspaceCommand)
export class CreateWorkspaceHandler implements ICommandHandler<CreateWorkspaceCommand, WorkspaceEntity> {
    constructor(
        @InjectRepository(WorkspaceEntity)
        private readonly workspaceRepository: Repository<WorkspaceEntity>,
        @InjectRepository(WorkspaceMemberEntity)
        private readonly memberRepository: Repository<WorkspaceMemberEntity>,
    ) {}

    async execute(command: CreateWorkspaceCommand, entityManager?: EntityManager): Promise<WorkspaceEntity> {
        const { ownerId, name, slug, type, contactEmail } = command.payload;

        const em = entityManager ?? this.workspaceRepository.manager;

        const workspace = em.create(WorkspaceEntity, {
            name,
            slug,
            type: type as WorkspaceType,
            ownerId,
            contactEmail: contactEmail ?? null,
        });

        await em.save(WorkspaceEntity, workspace);

        const member = em.create(WorkspaceMemberEntity, {
            workspaceId: workspace.id,
            userId: ownerId,
            role: WorkspaceMemberRole.OWNER,
        });

        await em.save(WorkspaceMemberEntity, member);

        return workspace;
    }
}
