import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { WorkspaceAction } from '../enums/workspace-action.enum';
import { WorkspacePermissionPolicy } from '../policies/workspace-permission.policy';
import { WorkspaceMemberEntity } from '../../../domain/entities/workspace-member.entity';

export interface WorkspaceRef {
    id: string;
    ownerId: string;
}

export interface WorkspaceAccessParams {
    userId: string;
    workspace: WorkspaceRef;
    action: WorkspaceAction;
}

@Injectable()
export class WorkspaceAccessService {
    constructor(
        @InjectDataSource()
        private readonly dataSource: DataSource,
    ) {}

    requireOwner(userId: string, workspaceOwnerId: string): void {
        if (userId !== workspaceOwnerId) {
            throw new ForbiddenException(
                'Esta operación requiere ser owner del workspace',
            );
        }
    }

    async authorize(params: WorkspaceAccessParams): Promise<void> {
        const allowed = await this.can(params);
        if (!allowed) {
            throw new ForbiddenException(
                `No tienes permiso para realizar la acción '${params.action}' sobre este workspace`,
            );
        }
    }

    async can(params: WorkspaceAccessParams): Promise<boolean> {
        const { userId, workspace, action } = params;

        if (workspace.ownerId === userId) {
            return true;
        }

        const member = await this.dataSource
            .getRepository(WorkspaceMemberEntity)
            .findOne({ where: { workspaceId: workspace.id, userId }, select: { role: true } });

        if (!member) {
            return false;
        }

        return WorkspacePermissionPolicy.memberCan(member.role, action);
    }
}
