import { Body, Controller, HttpCode, HttpStatus, Param, Post, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { TransferEventOwnershipCommand } from '../../commands/transfer-event-ownership/transfer-event-ownership.command';
import { TransferEventOwnershipRequestDto } from '../requests/transfer-event-ownership.request.dto';

@Controller('events')
@UseGuards(JwtAuthGuard)
export class TransferEventOwnershipController {
    constructor(private readonly commandBus: CommandBus) {}

    @Post(':id/transfer')
    @HttpCode(HttpStatus.NO_CONTENT)
    async transfer(
        @Param('id') eventId: string,
        @Body() dto: TransferEventOwnershipRequestDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<void> {
        await this.commandBus.execute(
            new TransferEventOwnershipCommand({
                eventId,
                recipientEmail: dto.recipientEmail,
                actorUserId: user.userId,
                actorWorkspaceId: user.workspaceId,
            }),
        );
    }
}
