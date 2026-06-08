import { Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { WorkspaceMemberEntity } from '../../../domain/entities/workspace-member.entity';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';
import { CreateWorkspaceCommand } from './create-workspace.command';

@Injectable()
@CommandHandler(CreateWorkspaceCommand)
export class CreateWorkspaceHandler implements ICommandHandler<CreateWorkspaceCommand, WorkspaceEntity> {
    constructor(private readonly dataSource: DataSource) {}

    async execute(command: CreateWorkspaceCommand): Promise<WorkspaceEntity> {
        const { ownerId, name, type, contactEmail } = command.payload;
        const slug = this.buildSlug(name);

        let workspace!: WorkspaceEntity;

        await this.dataSource.transaction(async (em) => {
            workspace = em.create(WorkspaceEntity, {
                name,
                slug,
                type,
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
        });

        return workspace;
    }

    private buildSlug(name: string): string {
        const base = name
            .toLowerCase()
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');

        const suffix = Math.random().toString(36).slice(2, 6);
        return `${base}-${suffix}`;
    }
}
