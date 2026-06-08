import { Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, EntityManager, Repository } from 'typeorm';
import { UpdateEntityHandler } from '../../../shared/cqrs';
import { resolveRepository } from '../../../shared/utils/repository.utils';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { WorkspaceAccessService } from '../../../shared/security/services/workspace-access.service';
import { WorkspaceAction } from '../../../shared/security/enums/workspace-action.enum';
import { UpdateWorkspaceCommand, UpdateWorkspaceCommandPayload } from './update-workspace.command';

@Injectable()
@CommandHandler(UpdateWorkspaceCommand)
export class UpdateWorkspaceHandler extends UpdateEntityHandler<
    WorkspaceEntity,
    UpdateWorkspaceCommandPayload,
    UpdateWorkspaceCommand
> {
    constructor(
        @InjectRepository(WorkspaceEntity)
        protected readonly repository: Repository<WorkspaceEntity>,
        private readonly workspaceAccess: WorkspaceAccessService,
    ) {
        super(repository);
    }

    protected async findEntity(
        payload: UpdateWorkspaceCommandPayload,
        entityManager?: EntityManager,
    ): Promise<WorkspaceEntity> {
        const repo = resolveRepository(this.repository, entityManager);
        const workspace = await repo.findOne({ where: { id: payload.workspaceId } });

        if (!workspace) {
            throw new NotFoundException('Workspace no encontrado');
        }

        return workspace;
    }

    protected async beforeUpdate(
        existingEntity: WorkspaceEntity,
        payload: UpdateWorkspaceCommandPayload,
    ): Promise<void> {
        await this.workspaceAccess.authorize({ userId: payload.actorId, workspace: existingEntity, action: WorkspaceAction.UPDATE_SETTINGS });
    }

    protected async buildEntityData(
        _existingEntity: WorkspaceEntity,
        payload: UpdateWorkspaceCommandPayload,
    ): Promise<DeepPartial<WorkspaceEntity>> {
        const updateData: DeepPartial<WorkspaceEntity> = {};

        if (payload.name !== undefined) updateData.name = payload.name;
        if (payload.contactEmail !== undefined) updateData.contactEmail = payload.contactEmail;

        return updateData;
    }
}
