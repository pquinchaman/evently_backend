import { Body, Controller, Param, Post, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { ResourceSerializer, SuccessMessage } from '../../../shared/http';
import { InviteEventCollaboratorCommand } from '../../commands/invite-event-collaborator/invite-event-collaborator.command';
import { InviteEventCollaboratorRequestDto } from '../requests/invite-event-collaborator.request.dto';
import { CollaboratorInvitationResponseDto } from '../responses/collaborator-invitation.response.dto';

@Controller('events')
@UseGuards(JwtAuthGuard)
export class InviteEventCollaboratorController {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly serializer: ResourceSerializer,
    ) {}

    @Post(':id/collaborators')
    @SuccessMessage('Invitación enviada exitosamente')
    async invite(
        @Param('id') eventId: string,
        @Body() dto: InviteEventCollaboratorRequestDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<CollaboratorInvitationResponseDto> {
        const invitation = await this.commandBus.execute(
            new InviteEventCollaboratorCommand({
                eventId,
                recipientEmail: dto.recipientEmail,
                role: dto.role,
                actorUserId: user.userId,
                actorLabel: user.fullName,
                actorWorkspaceId: user.workspaceId,
            }),
        );

        return this.serializer.serialize(invitation, CollaboratorInvitationResponseDto);
    }
}
