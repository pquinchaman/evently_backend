import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, EntityManager, Repository } from 'typeorm';
import { UpdateEntityHandler } from '../../../shared/cqrs';
import { resolveRepository } from '../../../shared/utils/repository.utils';
import { WorkspaceAccessService } from '../../../shared/security/services/workspace-access.service';
import { WorkspaceMemberEntity } from '../../../domain/entities/workspace-member.entity';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import {
    UpdateWorkspaceMemberRoleCommand,
    UpdateWorkspaceMemberRoleCommandPayload,
} from './update-workspace-member-role.command';

@Injectable()
@CommandHandler(UpdateWorkspaceMemberRoleCommand)
export class UpdateWorkspaceMemberRoleHandler extends UpdateEntityHandler<
    WorkspaceMemberEntity,
    UpdateWorkspaceMemberRoleCommandPayload,
    UpdateWorkspaceMemberRoleCommand
> {
    constructor(
        @InjectRepository(WorkspaceMemberEntity)
        protected readonly repository: Repository<WorkspaceMemberEntity>,
        @InjectRepository(WorkspaceEntity)
        private readonly workspaceRepository: Repository<WorkspaceEntity>,
        private readonly workspaceAccess: WorkspaceAccessService,
    ) {
        super(repository);
    }

    protected async findEntity(
        payload: UpdateWorkspaceMemberRoleCommandPayload,
        entityManager?: EntityManager,
    ): Promise<WorkspaceMemberEntity> {
        const repo = resolveRepository(this.repository, entityManager);
        const member = await repo.findOne({
            where: { id: payload.memberId, workspaceId: payload.workspaceId },
        });

        if (!member) {
            throw new NotFoundException('Miembro no encontrado en este workspace');
        }

        return member;
    }

    protected override async beforeUpdate(
        existingEntity: WorkspaceMemberEntity,
        payload: UpdateWorkspaceMemberRoleCommandPayload,
        entityManager?: EntityManager,
    ): Promise<void> {
        const workspaceRepo = resolveRepository(this.workspaceRepository, entityManager);

        const workspace = await workspaceRepo.findOne({
            where: { id: payload.workspaceId },
            select: { id: true, ownerId: true },
        });

        if (!workspace) {
            throw new NotFoundException('Workspace no encontrado');
        }

        // Solo el owner puede cambiar roles
        this.workspaceAccess.requireOwner(payload.actorId, workspace.ownerId);

        if (existingEntity.role === WorkspaceMemberRole.OWNER) {
            throw new ForbiddenException('No se puede cambiar el rol del owner del workspace');
        }

        if (payload.role === WorkspaceMemberRole.OWNER) {
            throw new ForbiddenException('No se puede asignar el rol OWNER mediante esta operación');
        }
    }

    protected async buildEntityData(
        _existingEntity: WorkspaceMemberEntity,
        payload: UpdateWorkspaceMemberRoleCommandPayload,
    ): Promise<DeepPartial<WorkspaceMemberEntity>> {
        return { role: payload.role };
    }
}
