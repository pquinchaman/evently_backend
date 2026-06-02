import { Controller, HttpCode, HttpStatus, Param, Post, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { SuccessMessage } from '../../../shared/http';
import { ResendEventCollaboratorInvitationCommand } from '../../commands/resend-event-collaborator-invitation/resend-event-collaborator-invitation.command';

@Controller('events')
@UseGuards(JwtAuthGuard)
export class ResendEventCollaboratorInvitationController {
    constructor(private readonly commandBus: CommandBus) {}

    @Post(':id/collaborators/invitations/:invitationId/resend')
    @HttpCode(HttpStatus.OK)
    @SuccessMessage('Invitación reenviada exitosamente')
    async resend(
        @Param('id') eventId: string,
        @Param('invitationId') invitationId: string,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<void> {
        await this.commandBus.execute(
            new ResendEventCollaboratorInvitationCommand({
                eventId,
                invitationId,
                actorUserId: user.userId,
                actorLabel: user.fullName,
            }),
        );
    }
}
