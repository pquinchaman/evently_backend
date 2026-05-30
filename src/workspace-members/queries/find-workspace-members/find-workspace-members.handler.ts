import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkspaceMemberEntity } from '../../../domain/entities/workspace-member.entity';
import { WorkspaceMemberInvitationEntity } from '../../../domain/entities/workspace-member-invitation.entity';
import { WorkspaceMemberInvitationStatus } from '../../../domain/enums/workspace-member-invitation-status.enum';
import { FindWorkspaceMembersQuery } from './find-workspace-members.query';
import { WorkspaceMemberListItem } from './find-workspace-members.result';

@Injectable()
@QueryHandler(FindWorkspaceMembersQuery)
export class FindWorkspaceMembersHandler
    implements IQueryHandler<FindWorkspaceMembersQuery, WorkspaceMemberListItem[]>
{
    constructor(
        @InjectRepository(WorkspaceMemberEntity)
        private readonly memberRepository: Repository<WorkspaceMemberEntity>,
        @InjectRepository(WorkspaceMemberInvitationEntity)
        private readonly invitationRepository: Repository<WorkspaceMemberInvitationEntity>,
    ) {}

    async execute(query: FindWorkspaceMembersQuery): Promise<WorkspaceMemberListItem[]> {
        const [members, pendingInvitations] = await Promise.all([
            this.memberRepository.find({
                where: { workspaceId: query.workspaceId },
                relations: { user: true, invitation: { invitedBy: true } },
                order: { createdAt: 'ASC' },
            }),
            this.invitationRepository.find({
                where: {
                    workspaceId: query.workspaceId,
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
