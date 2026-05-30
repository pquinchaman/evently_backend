import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { WorkspaceAction } from '../enums/workspace-action.enum';
import { WorkspacePermissionPolicy } from '../policies/workspace-permission.policy';
import { WorkspaceMemberEntity } from '../../../domain/entities/workspace-member.entity';

interface WorkspaceRef {
    id: string;
    ownerId: string;
}

@Injectable()
export class WorkspaceAccessService {
    constructor(
        @InjectDataSource()
        private readonly dataSource: DataSource,
    ) {}

    /**
     * Fase 0 (B2C): verifica que el usuario sea el owner del workspace.
     * Síncrono — usar cuando el ownerId ya está cargado y solo hace falta comparar.
     */
    requireOwner(userId: string, workspaceOwnerId: string): void {
        if (userId !== workspaceOwnerId) {
            throw new ForbiddenException(
                'Esta operación requiere ser owner del workspace',
            );
        }
    }

    /**
     * Fase 2+ (jerarquía completa): evalúa en orden —
     *   1. ¿Es owner del workspace?         → puede todo
     *   2. ¿Tiene rol en workspace_members? → permisos según WorkspaceMemberRole
     *   3. Ninguno                          → ForbiddenException
     */
    async authorize(actorId: string, workspace: WorkspaceRef, action: WorkspaceAction): Promise<void> {
        const allowed = await this.can(actorId, workspace, action);
        if (!allowed) {
            throw new ForbiddenException(
                `No tienes permiso para realizar la acción '${action}' sobre este workspace`,
            );
        }
    }

    async can(actorId: string, workspace: WorkspaceRef, action: WorkspaceAction): Promise<boolean> {
        if (workspace.ownerId === actorId) {
            return true;
        }

        const member = await this.dataSource
            .getRepository(WorkspaceMemberEntity)
            .findOne({ where: { workspaceId: workspace.id, userId: actorId }, select: { role: true } });

        if (!member) {
            return false;
        }

        return WorkspacePermissionPolicy.memberCan(member.role, action);
    }
}
