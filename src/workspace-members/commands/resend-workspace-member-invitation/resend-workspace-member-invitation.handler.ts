import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { CommandHandler, EventBus, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkspaceMemberInvitationEntity } from '../../../domain/entities/workspace-member-invitation.entity';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { WorkspaceMemberInvitationStatus } from '../../../domain/enums/workspace-member-invitation-status.enum';
import { InvitationTokenService } from '../../../shared/invitations';
import { WorkspaceAccessService } from '../../../shared/security/services/workspace-access.service';
import { WorkspaceAction } from '../../../shared/security/enums/workspace-action.enum';
import { WorkspaceMemberInvitedNotificationEvent } from '../../../domain/notifications/workspace-member-invited.notification-event';
import { ResendWorkspaceMemberInvitationCommand } from './resend-workspace-member-invitation.command';

@Injectable()
@CommandHandler(ResendWorkspaceMemberInvitationCommand)
export class ResendWorkspaceMemberInvitationHandler
    implements ICommandHandler<ResendWorkspaceMemberInvitationCommand>
{
    constructor(
        @InjectRepository(WorkspaceMemberInvitationEntity)
        private readonly invitationRepository: Repository<WorkspaceMemberInvitationEntity>,
        @InjectRepository(WorkspaceEntity)
        private readonly workspaceRepository: Repository<WorkspaceEntity>,
        private readonly workspaceAccess: WorkspaceAccessService,
        private readonly invitationToken: InvitationTokenService,
        private readonly eventBus: EventBus,
    ) {}

    async execute(command: ResendWorkspaceMemberInvitationCommand): Promise<void> {
        const { workspaceId, invitationId, actorId, actorLabel } = command.payload;

        // Verificar que el workspace existe y el usuario tiene permisos
        const workspace = await this.workspaceRepository.findOne({
            where: { id: workspaceId },
            select: { id: true, ownerId: true, name: true },
        });

        if (!workspace) {
            throw new NotFoundException('Workspace no encontrado');
        }

        await this.workspaceAccess.authorize({
            userId: actorId,
            workspace,
            action: WorkspaceAction.MANAGE_MEMBERS,
        });

        // Buscar la invitación
        const invitation = await this.invitationRepository.findOne({
            where: { id: invitationId, workspaceId },
            select: {
                id: true,
                workspaceId: true,
                recipientEmail: true,
                role: true,
                status: true,
                tokenExpiresAt: true,
            },
        });

        if (!invitation) {
            throw new NotFoundException('Invitación no encontrada');
        }

        // Validar que la invitación está en estado pendiente o expirada
        if (invitation.status === WorkspaceMemberInvitationStatus.ACCEPTED) {
            throw new ForbiddenException('La invitación ya fue aceptada');
        }

        if (invitation.status === WorkspaceMemberInvitationStatus.REJECTED) {
            throw new ForbiddenException('La invitación fue rechazada');
        }

        // Generar nuevo token y fecha de expiración
        const { token, expiresAt } = this.invitationToken.generate();

        // Actualizar la invitación con nuevo token
        await this.invitationRepository.update(invitation.id, {
            status: WorkspaceMemberInvitationStatus.PENDING,
            acceptToken: token,
            tokenExpiresAt: expiresAt,
        });

        // Publicar evento para enviar notificación
        this.eventBus.publish(
            new WorkspaceMemberInvitedNotificationEvent(
                invitation.recipientEmail,
                workspace.name,
                actorLabel,
                token,
            ),
        );
    }
}
