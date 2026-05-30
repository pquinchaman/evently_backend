import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { WorkspaceAction } from '../enums/workspace-action.enum';
import { WorkspaceMemberEntity } from '../../../domain/entities/workspace-member.entity';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';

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
    assertOwnership(userId: string, workspaceOwnerId: string, action: WorkspaceAction): void {
        if (userId !== workspaceOwnerId) {
            throw new ForbiddenException(
                `No tienes permiso para realizar la acción '${action}' sobre este workspace`,
            );
        }
    }

    /**
     * Fase 2+ (jerarquía completa): evalúa en orden —
     *   1. ¿Es owner del workspace?       → puede todo
     *   2. ¿Tiene rol en workspace_members? → permisos según WorkspaceMemberRole
     *   3. Ninguno                         → ForbiddenException
     */
    async assertCan(actorId: string, workspace: WorkspaceRef, action: WorkspaceAction): Promise<void> {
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

        return this.memberCan(member.role, action);
    }

    private memberCan(role: WorkspaceMemberRole, action: WorkspaceAction): boolean {
        switch (role) {
            case WorkspaceMemberRole.OWNER:
                return true;
            case WorkspaceMemberRole.ADMIN:
                return [
                    WorkspaceAction.VIEW,
                    WorkspaceAction.MANAGE_MEMBERS,
                    WorkspaceAction.MANAGE_EVENTS,
                    WorkspaceAction.UPDATE_SETTINGS,
                ].includes(action);
            case WorkspaceMemberRole.ORGANIZER:
                return [WorkspaceAction.VIEW, WorkspaceAction.MANAGE_EVENTS].includes(action);
            case WorkspaceMemberRole.VIEWER:
            case WorkspaceMemberRole.CLIENT:
                return action === WorkspaceAction.VIEW;
            default:
                return false;
        }
    }
}
