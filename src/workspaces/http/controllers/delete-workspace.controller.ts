import { Controller, Delete, HttpCode, HttpStatus, Param, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { CurrentUser, JwtAuthGuard } from '../../../shared/security';
import { AuthenticatedUser } from '../../../shared/security/interfaces/authenticated-user.interface';
import { DeleteWorkspaceCommand } from '../../commands/delete-workspace/delete-workspace.command';

@Controller('workspaces')
@UseGuards(JwtAuthGuard)
export class DeleteWorkspaceController {
    constructor(private readonly commandBus: CommandBus) {}

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    async delete(
        @Param('id') id: string,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<void> {
        await this.commandBus.execute(
            new DeleteWorkspaceCommand({ workspaceId: id, actorId: user.userId }),
        );
    }
}
