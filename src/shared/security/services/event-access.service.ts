import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { EventAction } from '../enums/event-action.enum';
import { EventPermissionPolicy } from '../policies/event-permission.policy';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { WorkspaceMemberEntity } from '../../../domain/entities/workspace-member.entity';
import { EventCollaboratorEntity } from '../../../domain/entities/event-collaborator.entity';

export interface EventRef {
    id: string;
    workspaceId: string;
}

export interface EventAccessParams {
    userId: string;
    event: EventRef;
    action: EventAction;
    activeWorkspaceId?: string;
}

@Injectable()
export class EventAccessService {
    constructor(
        @InjectDataSource()
        private readonly dataSource: DataSource,
    ) {}

    async authorize(params: EventAccessParams): Promise<void> {
        const allowed = await this.can(params);
        if (!allowed) {
            throw new ForbiddenException(
                `No tienes permiso para realizar la acción '${params.action}' sobre este evento`,
            );
        }
    }

    async can(params: EventAccessParams): Promise<boolean> {
        const { userId, event, action, activeWorkspaceId } = params;
        const workspaceContextMatches = !activeWorkspaceId || activeWorkspaceId === event.workspaceId;

        if (workspaceContextMatches) {
            const workspace = await this.dataSource
                .getRepository(WorkspaceEntity)
                .findOne({ where: { id: event.workspaceId }, select: { ownerId: true } });

            if (workspace?.ownerId === userId) return true;

            const member = await this.dataSource
                .getRepository(WorkspaceMemberEntity)
                .findOne({ where: { workspaceId: event.workspaceId, userId }, select: { role: true } });

            if (member && EventPermissionPolicy.workspaceMemberCan(member.role, action)) return true;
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
