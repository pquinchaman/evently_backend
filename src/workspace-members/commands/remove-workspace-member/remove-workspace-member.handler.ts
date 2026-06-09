import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkspaceAccessService } from '../../../shared/security/services/workspace-access.service';
import { WorkspaceAction } from '../../../shared/security/enums/workspace-action.enum';
import { WorkspaceMemberEntity } from '../../../domain/entities/workspace-member.entity';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { EventEntity } from '../../../domain/entities/event.entity';
import { RemoveWorkspaceMemberStrategy } from '../../../domain/enums/remove-workspace-member-strategy.enum';
import { RemoveWorkspaceMemberCommand } from './remove-workspace-member.command';

@Injectable()
@CommandHandler(RemoveWorkspaceMemberCommand)
export class RemoveWorkspaceMemberHandler
    implements ICommandHandler<RemoveWorkspaceMemberCommand, void>
{
    constructor(
        @InjectRepository(WorkspaceMemberEntity)
        private readonly memberRepository: Repository<WorkspaceMemberEntity>,
        @InjectRepository(WorkspaceEntity)
        private readonly workspaceRepository: Repository<WorkspaceEntity>,
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
        private readonly workspaceAccess: WorkspaceAccessService,
    ) {}

    async execute(command: RemoveWorkspaceMemberCommand): Promise<void> {
        const { workspaceId, memberId, actorId, strategy } = command.payload;

        const workspace = await this.workspaceRepository.findOne({
            where: { id: workspaceId },
            select: { id: true, ownerId: true },
        });

        if (!workspace) {
            throw new NotFoundException('Workspace no encontrado');
        }

        await this.workspaceAccess.authorize({ userId: actorId, workspace, action: WorkspaceAction.MANAGE_MEMBERS });

        const member = await this.memberRepository.findOne({
            where: { id: memberId, workspaceId },
            select: { id: true, role: true, userId: true },
        });

        if (!member) {
            throw new NotFoundException('Miembro no encontrado en este workspace');
        }

        if (member.role === WorkspaceMemberRole.OWNER) {
            throw new ForbiddenException('No se puede remover al owner del workspace');
        }

        const actor = await this.memberRepository.findOne({
            where: { userId: actorId, workspaceId },
            select: { id: true, role: true },
        });

        if (actor?.role === WorkspaceMemberRole.ADMIN && member.role === WorkspaceMemberRole.ADMIN) {
            throw new ForbiddenException('Un administrador no puede remover a otro administrador');
        }

        if (strategy === RemoveWorkspaceMemberStrategy.REASSIGN_TO_OWNER) {
            await this.eventRepository.update(
                { workspaceId, createdById: member.userId },
                { createdById: workspace.ownerId },
            );
        }

        await this.memberRepository.softDelete(member.id);
    }
}
