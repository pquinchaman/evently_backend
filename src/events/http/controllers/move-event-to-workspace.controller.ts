import {
    Body,
    Controller,
    HttpCode,
    HttpStatus,
    Param,
    Post,
    UseGuards,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { MoveEventToWorkspaceCommand } from '../../commands/move-event-to-workspace/move-event-to-workspace.command';
import { MoveEventToWorkspaceRequestDto } from '../requests/move-event-to-workspace.request.dto';
import {
    JwtAuthGuard,
    CurrentUser,
    AuthenticatedUser,
} from '../../../shared/security';

@Controller('events')
@UseGuards(JwtAuthGuard)
export class MoveEventToWorkspaceController {
    constructor(private readonly commandBus: CommandBus) {}

    @Post(':id/move')
    @HttpCode(HttpStatus.NO_CONTENT)
    async move(
        @Param('id') id: string,
        @Body() body: MoveEventToWorkspaceRequestDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<void> {
        await this.commandBus.execute(
            new MoveEventToWorkspaceCommand({
                eventId: id,
                targetWorkspaceId: body.targetWorkspaceId,
                actorUserId: user.userId,
                actorWorkspaceId: user.workspaceId,
            }),
        );
    }
}
