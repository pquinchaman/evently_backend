import { Controller, Param, Post, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { CurrentUser, JwtAuthGuard } from '../../../shared/security';
import { AuthenticatedUser } from '../../../shared/security/interfaces/authenticated-user.interface';
import { SwitchWorkspaceCommand } from '../../../auth/commands/switch-workspace/switch-workspace.command';
import { LoginResponseDto } from '../../../auth';

@Controller('workspaces')
@UseGuards(JwtAuthGuard)
export class SwitchWorkspaceController {
    constructor(private readonly commandBus: CommandBus) {}

    @Post(':id/switch')
    async switch(
        @Param('id') targetWorkspaceId: string,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<LoginResponseDto> {
        return this.commandBus.execute(
            new SwitchWorkspaceCommand({
                actorId: user.userId,
                actorEmail: user.email,
                actorFullName: user.fullName,
                currentSessionId: user.sessionId!,
                targetWorkspaceId,
            }),
        );
    }
}
