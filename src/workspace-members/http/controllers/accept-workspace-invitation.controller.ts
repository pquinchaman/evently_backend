import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { AcceptWorkspaceInvitationCommand } from '../../commands/accept-workspace-invitation/accept-workspace-invitation.command';
import { WorkspaceInvitationTokenRequestDto } from '../requests/workspace-invitation-token.request.dto';

@Controller('invitations/workspace')
export class AcceptWorkspaceInvitationController {
    constructor(private readonly commandBus: CommandBus) {}

    @Post('accept')
    @HttpCode(HttpStatus.OK)
    async accept(@Body() body: WorkspaceInvitationTokenRequestDto): Promise<void> {
        await this.commandBus.execute(
            new AcceptWorkspaceInvitationCommand({ token: body.token }),
        );
    }
}
