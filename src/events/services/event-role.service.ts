import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { WorkspaceEntity } from '../../domain/entities/workspace.entity';
import { WorkspaceMemberEntity } from '../../domain/entities/workspace-member.entity';
import { EventCollaboratorEntity } from '../../domain/entities/event-collaborator.entity';
import { EventViewerRole } from '../../domain/enums/event-viewer-role.enum';
import { EventCollaboratorRole } from '../../domain/enums/event-collaborator-role.enum';
import { WorkspaceMemberRole } from '../../domain/enums/workspace-member-role.enum';

const COLLABORATOR_TO_VIEWER_ROLE: Record<EventCollaboratorRole, EventViewerRole> = {
    [EventCollaboratorRole.CO_ORGANIZER]: EventViewerRole.CO_ORGANIZER,
    [EventCollaboratorRole.VIEWER]:       EventViewerRole.VIEWER,
    [EventCollaboratorRole.CLIENT]:       EventViewerRole.CLIENT,
};

const WORKSPACE_MEMBER_TO_VIEWER_ROLE: Partial<Record<WorkspaceMemberRole, EventViewerRole>> = {
    [WorkspaceMemberRole.ADMIN]:     EventViewerRole.CO_ORGANIZER,
    [WorkspaceMemberRole.ORGANIZER]: EventViewerRole.CO_ORGANIZER,
    [WorkspaceMemberRole.VIEWER]:    EventViewerRole.VIEWER,
    [WorkspaceMemberRole.CLIENT]:    EventViewerRole.CLIENT,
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
     * Precedencia: workspace owner → workspace member → event collaborator → viewer (fallback)
     */
    async resolveViewerRole(
        userId: string,
        event: { id: string; workspaceId: string },
    ): Promise<EventViewerRole> {
        const workspace = await this.dataSource
            .getRepository(WorkspaceEntity)
            .findOne({ where: { id: event.workspaceId }, select: { ownerId: true } });

        if (workspace?.ownerId === userId) return EventViewerRole.OWNER;

        const member = await this.dataSource
            .getRepository(WorkspaceMemberEntity)
            .findOne({ where: { workspaceId: event.workspaceId, userId }, select: { role: true } });

        if (member) {
            const role = WORKSPACE_MEMBER_TO_VIEWER_ROLE[member.role];
            if (role) return role;
        }

        const collaborator = await this.dataSource
            .getRepository(EventCollaboratorEntity)
            .findOne({ where: { eventId: event.id, userId }, select: { role: true } });

        if (collaborator) return COLLABORATOR_TO_VIEWER_ROLE[collaborator.role];

        return EventViewerRole.VIEWER;
    }
}
