import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { WorkspaceEntity } from '../../domain/entities/workspace.entity';
import { EventCollaboratorEntity } from '../../domain/entities/event-collaborator.entity';
import { EventViewerRole } from '../../domain/enums/event-viewer-role.enum';
import { EventCollaboratorRole } from '../../domain/enums/event-collaborator-role.enum';

const COLLABORATOR_TO_VIEWER_ROLE: Record<EventCollaboratorRole, EventViewerRole> = {
    [EventCollaboratorRole.CO_ORGANIZER]: EventViewerRole.CO_ORGANIZER,
    [EventCollaboratorRole.VIEWER]:       EventViewerRole.VIEWER,
    [EventCollaboratorRole.CLIENT]:       EventViewerRole.CLIENT,
};

@Injectable()
export class EventRoleService {
    constructor(
        @InjectDataSource()
        private readonly dataSource: DataSource,
    ) {}

    /**
     * Devuelve el rol del usuario respecto a un evento específico.
     * Usado para enriquecer respuestas HTTP con contexto de permisos de UI.
     *
     * Precedencia: owner del workspace → collaborator del evento → viewer (fallback)
     *
     * TODO Fase 2: incluir WorkspaceMemberRole en la resolución para B2B.
     */
    async resolveViewerRole(
        userId: string,
        event: { id: string; workspaceId: string },
    ): Promise<EventViewerRole> {
        const workspace = await this.dataSource
            .getRepository(WorkspaceEntity)
            .findOne({ where: { id: event.workspaceId }, select: { ownerId: true } });

        if (workspace?.ownerId === userId) return EventViewerRole.OWNER;

        const collaborator = await this.dataSource
            .getRepository(EventCollaboratorEntity)
            .findOne({ where: { eventId: event.id, userId }, select: { role: true } });

        if (collaborator) return COLLABORATOR_TO_VIEWER_ROLE[collaborator.role];

        return EventViewerRole.VIEWER;
    }
}
