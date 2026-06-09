import { Injectable, NotFoundException } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { WorkspaceMemberEntity } from '../../../domain/entities/workspace-member.entity';
import { WorkspaceMemberInvitationEntity } from '../../../domain/entities/workspace-member-invitation.entity';
import { WorkspaceMemberInvitationStatus } from '../../../domain/enums/workspace-member-invitation-status.enum';
import { WorkspaceAccessService } from '../../../shared/security/services/workspace-access.service';
import { WorkspaceAction } from '../../../shared/security/enums/workspace-action.enum';
import { FindWorkspaceMembersQuery } from './find-workspace-members.query';
import { WorkspaceMemberListItem } from './find-workspace-members.result';

@Injectable()
@QueryHandler(FindWorkspaceMembersQuery)
export class FindWorkspaceMembersHandler
    implements IQueryHandler<FindWorkspaceMembersQuery, WorkspaceMemberListItem[]>
{
    constructor(
        @InjectRepository(WorkspaceEntity)
        private readonly workspaceRepository: Repository<WorkspaceEntity>,
        @InjectRepository(WorkspaceMemberEntity)
        private readonly memberRepository: Repository<WorkspaceMemberEntity>,
        @InjectRepository(WorkspaceMemberInvitationEntity)
        private readonly invitationRepository: Repository<WorkspaceMemberInvitationEntity>,
        @InjectDataSource()
        private readonly dataSource: DataSource,
        private readonly workspaceAccess: WorkspaceAccessService,
    ) {}

    async execute(query: FindWorkspaceMembersQuery): Promise<WorkspaceMemberListItem[]> {
        const { workspaceId, actorId } = query;

        const workspace = await this.workspaceRepository.findOne({
            where: { id: workspaceId },
            select: { id: true, ownerId: true },
        });

        if (!workspace) {
            throw new NotFoundException('Workspace no encontrado');
        }

        await this.workspaceAccess.authorize({ userId: actorId, workspace, action: WorkspaceAction.VIEW });

        const [members, pendingInvitations, eventCountRows] = await Promise.all([
            this.memberRepository.find({
                where: { workspaceId },
                relations: { user: true, invitation: { invitedBy: true } },
                order: { createdAt: 'ASC' },
            }),
            this.invitationRepository.find({
                where: {
                    workspaceId,
                    status: WorkspaceMemberInvitationStatus.PENDING,
                },
                relations: { invitedBy: true },
                order: { createdAt: 'ASC' },
            }),
            this.dataSource.query<Array<{ created_by_id: string; cnt: string }>>(
                `SELECT created_by_id, COUNT(*) AS cnt
                 FROM events
                 WHERE workspace_id = ?
                 GROUP BY created_by_id`,
                [workspaceId],
            ),
        ]);

        const eventCountByUserId = new Map(
            eventCountRows.map((r) => [r.created_by_id, Number(r.cnt)]),
        );

        const activeItems: WorkspaceMemberListItem[] = members.map((m) => ({
            id: m.id,
            status: 'active',
            role: m.role,
            userId: m.userId,
            email: m.user.email,
            fullName: m.user.fullName,
            invitedById: m.invitation?.invitedBy?.id ?? null,
            invitedByFullName: m.invitation?.invitedBy?.fullName ?? null,
            createdAt: m.createdAt,
            eventCount: eventCountByUserId.get(m.userId) ?? 0,
        }));

        const pendingItems: WorkspaceMemberListItem[] = pendingInvitations.map((inv) => ({
            id: inv.id,
            status: 'pending',
            role: inv.role,
            userId: null,
            email: inv.recipientEmail,
            fullName: null,
            invitedById: inv.invitedBy?.id ?? null,
            invitedByFullName: inv.invitedBy?.fullName ?? null,
            createdAt: inv.createdAt,
            eventCount: 0,
        }));

        return [...activeItems, ...pendingItems];
    }
}
