import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { EventAction } from '../enums/event-action.enum';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { WorkspaceMemberEntity } from '../../../domain/entities/workspace-member.entity';
import { EventCollaboratorEntity } from '../../../domain/entities/event-collaborator.entity';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';
import { EventCollaboratorRole } from '../../../domain/enums/event-collaborator-role.enum';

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
     * Fase 0 (B2C): verifica que el workspaceId del usuario coincida con el del evento.
     * El workspaceId del usuario viene del JWT; el del evento viene de la entidad ya cargada.
     * Síncrono, sin consultas a DB — usar cuando el contexto de workspace ya está resuelto.
     */
    assertOwnership(userWorkspaceId: string, eventWorkspaceId: string, action: EventAction): void {
        if (userWorkspaceId !== eventWorkspaceId) {
            throw new ForbiddenException(
                `No tienes permiso para realizar la acción '${action}' sobre este evento`,
            );
        }
    }

    /**
     * Fase 1+ (jerarquía completa): evalúa en orden —
     *   1. ¿Es owner del workspace?         → puede todo
     *   2. ¿Tiene rol en el workspace?      → permisos según WorkspaceMemberRole
     *   3. ¿Tiene rol en el evento?         → permisos según EventCollaboratorRole
     *   4. Ninguno                          → ForbiddenException
     */
    async assertCan(userId: string, event: EventRef, action: EventAction): Promise<void> {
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

        if (member && this.workspaceMemberCan(member.role, action)) {
            return true;
        }

        const collaborator = await this.dataSource
            .getRepository(EventCollaboratorEntity)
            .findOne({ where: { eventId: event.id, userId }, select: { role: true } });

        if (collaborator) {
            return this.eventCollaboratorCan(collaborator.role, action);
        }

        return false;
    }

    private workspaceMemberCan(role: WorkspaceMemberRole, action: EventAction): boolean {
        switch (role) {
            case WorkspaceMemberRole.OWNER:
                return true;
            case WorkspaceMemberRole.ADMIN:
                return [
                    EventAction.VIEW,
                    EventAction.EDIT,
                    EventAction.PUBLISH,
                    EventAction.CANCEL,
                    EventAction.ARCHIVE,
                    EventAction.MANAGE_GUESTS,
                    EventAction.INVITE_COLLABORATOR,
                ].includes(action);
            case WorkspaceMemberRole.ORGANIZER:
                return [
                    EventAction.VIEW,
                    EventAction.EDIT,
                    EventAction.PUBLISH,
                    EventAction.CANCEL,
                    EventAction.MANAGE_GUESTS,
                ].includes(action);
            case WorkspaceMemberRole.VIEWER:
                return action === EventAction.VIEW;
            case WorkspaceMemberRole.CLIENT:
                return false;
            default:
                return false;
        }
    }

    private eventCollaboratorCan(role: EventCollaboratorRole, action: EventAction): boolean {
        switch (role) {
            case EventCollaboratorRole.CO_ORGANIZER:
                return [
                    EventAction.VIEW,
                    EventAction.EDIT,
                    EventAction.PUBLISH,
                    EventAction.CANCEL,
                    EventAction.MANAGE_GUESTS,
                ].includes(action);
            case EventCollaboratorRole.VIEWER:
            case EventCollaboratorRole.CLIENT:
                return action === EventAction.VIEW;
            default:
                return false;
        }
    }
}
