import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { WorkspaceEntity } from '../../domain/entities/workspace.entity';
import { WorkspaceMemberEntity } from '../../domain/entities/workspace-member.entity';
import { EventCollaboratorEntity } from '../../domain/entities/event-collaborator.entity';
import { EventCapabilities, EventCapabilitiesPolicy } from '../../shared/security/policies/event-capabilities.policy';

@Injectable()
export class EventCapabilitiesService {
    constructor(
        @InjectDataSource()
        private readonly dataSource: DataSource,
    ) {}

    async compute(
        userId: string,
        event: { id: string; workspaceId: string },
    ): Promise<EventCapabilities> {
        const workspace = await this.dataSource
            .getRepository(WorkspaceEntity)
            .findOne({ where: { id: event.workspaceId }, select: { ownerId: true } });

        if (workspace?.ownerId === userId) {
            return EventCapabilitiesPolicy.owner();
        }

        const member = await this.dataSource
            .getRepository(WorkspaceMemberEntity)
            .findOne({ where: { workspaceId: event.workspaceId, userId }, select: { role: true } });

        if (member) {
            return EventCapabilitiesPolicy.fromWorkspaceMember(member.role);
        }

        const collaborator = await this.dataSource
            .getRepository(EventCollaboratorEntity)
            .findOne({ where: { eventId: event.id, userId }, select: { role: true } });

        if (collaborator) {
            return EventCapabilitiesPolicy.fromCollaborator(collaborator.role);
        }

        return EventCapabilitiesPolicy.none();
    }
}
