import {
    Injectable,
    NotFoundException,
    BadRequestException,
    ForbiddenException,
} from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { MoveEventToWorkspaceCommand } from './move-event-to-workspace.command';
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';
import { EventStatus } from '../../../domain/enums/event-status.enum';

interface CollaboratorRow {
    id: string;
    user_id: string;
}

interface WorkspaceMemberRow {
    user_id: string;
}

interface AffectedCollaboratorRow {
    collaboratorId: string;
    userId: string;
    fullName: string;
    email: string;
}

export interface MoveEventToWorkspaceResult {
    affectedCollaborators: AffectedCollaboratorRow[];
}

@Injectable()
@CommandHandler(MoveEventToWorkspaceCommand)
export class MoveEventToWorkspaceHandler implements ICommandHandler<MoveEventToWorkspaceCommand> {
    constructor(
        @InjectDataSource()
        private readonly dataSource: DataSource,
        private readonly eventAccessService: EventAccessService,
    ) {}

    async execute(command: MoveEventToWorkspaceCommand): Promise<void> {
        const { eventId, targetWorkspaceId, actorUserId, actorWorkspaceId } = command.payload;

        const [eventRows]: [any[]] = await this.dataSource.query(
            `SELECT id, workspace_id, status FROM events WHERE id = ? AND deleted_at IS NULL LIMIT 1`,
            [eventId],
        );

        if (!eventRows.length) {
            throw new NotFoundException(`Event with id ${eventId} not found`);
        }

        const event = eventRows[0];

        if (event.status === EventStatus.ARCHIVED) {
            throw new BadRequestException('Cannot move an archived event');
        }

        if (event.workspace_id === targetWorkspaceId) {
            throw new BadRequestException('Event is already in the target workspace');
        }

        await this.eventAccessService.authorize({
            userId: actorUserId,
            event: { id: eventId, workspaceId: event.workspace_id },
            action: EventAction.MOVE_WORKSPACE,
            activeWorkspaceId: actorWorkspaceId,
        });

        const [targetWorkspaceRows]: [any[]] = await this.dataSource.query(
            `SELECT id, owner_id FROM workspaces WHERE id = ? AND deleted_at IS NULL LIMIT 1`,
            [targetWorkspaceId],
        );

        if (!targetWorkspaceRows.length) {
            throw new NotFoundException(`Target workspace with id ${targetWorkspaceId} not found`);
        }

        const targetWorkspace = targetWorkspaceRows[0];
        const actorIsTargetOwner = targetWorkspace.owner_id === actorUserId;

        if (!actorIsTargetOwner) {
            const [memberRows]: [any[]] = await this.dataSource.query(
                `SELECT id FROM workspace_members WHERE workspace_id = ? AND user_id = ? AND deleted_at IS NULL LIMIT 1`,
                [targetWorkspaceId, actorUserId],
            );
            if (!memberRows.length) {
                throw new ForbiddenException('You are not a member of the target workspace');
            }
        }

        const [collaboratorRows]: [CollaboratorRow[]] = await this.dataSource.query(
            `SELECT id, user_id FROM event_collaborators WHERE event_id = ? AND deleted_at IS NULL`,
            [eventId],
        );

        if (collaboratorRows.length > 0) {
            const [targetMemberRows]: [WorkspaceMemberRow[]] = await this.dataSource.query(
                `SELECT user_id FROM workspace_members WHERE workspace_id = ? AND deleted_at IS NULL`,
                [targetWorkspaceId],
            );

            const targetMemberUserIds = new Set([
                targetWorkspace.owner_id,
                ...targetMemberRows.map((m) => m.user_id),
            ]);

            const collaboratorsToRevoke = collaboratorRows.filter(
                (c) => !targetMemberUserIds.has(c.user_id),
            );

            if (collaboratorsToRevoke.length > 0) {
                const idsToRevoke = collaboratorsToRevoke.map((c) => c.id);
                const placeholders = idsToRevoke.map(() => '?').join(', ');
                await this.dataSource.query(
                    `UPDATE event_collaborators SET deleted_at = NOW() WHERE id IN (${placeholders})`,
                    idsToRevoke,
                );
            }
        }

        await this.dataSource.query(
            `UPDATE events SET workspace_id = ?, updated_at = NOW() WHERE id = ?`,
            [targetWorkspaceId, eventId],
        );
    }
}
