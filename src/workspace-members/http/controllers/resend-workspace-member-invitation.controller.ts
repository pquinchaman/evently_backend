import { Controller, HttpCode, HttpStatus, Param, Post, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { SuccessMessage } from '../../../shared/http';
import { ResendWorkspaceMemberInvitationCommand } from '../../commands/resend-workspace-member-invitation/resend-workspace-member-invitation.command';

@Controller('workspaces')
@UseGuards(JwtAuthGuard)
export class ResendWorkspaceMemberInvitationController {
    constructor(private readonly commandBus: CommandBus) {}

    @Post(':id/invitations/:invitationId/resend')
    @HttpCode(HttpStatus.OK)
    @SuccessMessage('Invitación reenviada exitosamente')
    async resend(
        @Param('id') workspaceId: string,
        @Param('invitationId') invitationId: string,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<void> {
        await this.commandBus.execute(
            new ResendWorkspaceMemberInvitationCommand({
                workspaceId,
                invitationId,
                actorId: user.userId,
                actorLabel: user.fullName,
            }),
        );
    }
}
