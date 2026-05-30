import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { EventAction } from '../enums/event-action.enum';
import { EventPermissionPolicy } from '../policies/event-permission.policy';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { WorkspaceMemberEntity } from '../../../domain/entities/workspace-member.entity';
import { EventCollaboratorEntity } from '../../../domain/entities/event-collaborator.entity';

interface EventRef {
    id: string;
    workspaceId: string;
}

@Injectable()
export class EventAccessService {
    constructor(
        @InjectDataSource()
        private readonly dataSource: DataSource,
    ) {}

    /**
     * Fase 0 (B2C): verifica que el workspaceId del JWT coincida con el del evento.
     * Síncrono, sin consultas a DB — usar cuando el contexto de workspace ya está resuelto.
     */
    requireSameWorkspace(userWorkspaceId: string, eventWorkspaceId: string): void {
        if (userWorkspaceId !== eventWorkspaceId) {
            throw new ForbiddenException('No tienes permiso para acceder a este evento');
        }
    }

    /**
     * Fase 1+ (jerarquía completa): evalúa en orden —
     *   1. ¿Es owner del workspace?         → puede todo
     *   2. ¿Tiene rol en el workspace?      → permisos según WorkspaceMemberRole
     *   3. ¿Tiene rol en el evento?         → permisos según EventCollaboratorRole
     *   4. Ninguno                          → ForbiddenException
     */
    async authorize(userId: string, event: EventRef, action: EventAction): Promise<void> {
        const allowed = await this.can(userId, event, action);
        if (!allowed) {
            throw new ForbiddenException(
                `No tienes permiso para realizar la acción '${action}' sobre este evento`,
            );
        }
    }

    async can(userId: string, event: EventRef, action: EventAction): Promise<boolean> {
        const workspace = await this.dataSource
            .getRepository(WorkspaceEntity)
            .findOne({ where: { id: event.workspaceId }, select: { ownerId: true } });

        if (workspace?.ownerId === userId) {
            return true;
        }

        const member = await this.dataSource
            .getRepository(WorkspaceMemberEntity)
            .findOne({ where: { workspaceId: event.workspaceId, userId }, select: { role: true } });

        if (member && EventPermissionPolicy.workspaceMemberCan(member.role, action)) {
            return true;
        }

        const collaborator = await this.dataSource
            .getRepository(EventCollaboratorEntity)
            .findOne({ where: { eventId: event.id, userId }, select: { role: true } });

        if (collaborator) {
            return EventPermissionPolicy.eventCollaboratorCan(collaborator.role, action);
        }

        return false;
    }
}
