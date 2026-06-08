import { Body, Controller, HttpCode, HttpStatus, Param, Post, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { InviteWorkspaceMemberCommand } from '../../commands/invite-workspace-member/invite-workspace-member.command';
import { InviteWorkspaceMemberRequestDto } from '../requests/invite-workspace-member.request.dto';

@Controller('workspaces')
@UseGuards(JwtAuthGuard)
export class InviteWorkspaceMemberController {
    constructor(private readonly commandBus: CommandBus) {}

    @Post(':id/members')
    @HttpCode(HttpStatus.CREATED)
    async invite(
        @Param('id') workspaceId: string,
        @Body() body: InviteWorkspaceMemberRequestDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<void> {
        await this.commandBus.execute(
            new InviteWorkspaceMemberCommand({
                workspaceId,
                actorId: user.userId,
                actorLabel: user.fullName,
                invitedEmail: body.email,
                role: body.role,
            }),
        );
    }
}
