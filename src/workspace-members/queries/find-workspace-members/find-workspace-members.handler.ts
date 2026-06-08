import { Injectable, NotFoundException } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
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

        const [members, pendingInvitations] = await Promise.all([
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
        ]);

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
        }));

        return [...activeItems, ...pendingItems];
    }
}
