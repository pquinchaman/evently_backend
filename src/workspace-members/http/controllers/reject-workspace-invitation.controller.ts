import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { RejectWorkspaceInvitationCommand } from '../../commands/reject-workspace-invitation/reject-workspace-invitation.command';
import { WorkspaceInvitationTokenRequestDto } from '../requests/workspace-invitation-token.request.dto';

@Controller('invitations/workspace')
export class RejectWorkspaceInvitationController {
    constructor(private readonly commandBus: CommandBus) {}

    @Post('reject')
    @HttpCode(HttpStatus.OK)
    async reject(@Body() body: WorkspaceInvitationTokenRequestDto): Promise<void> {
        await this.commandBus.execute(
            new RejectWorkspaceInvitationCommand({ token: body.token }),
        );
    }
}
