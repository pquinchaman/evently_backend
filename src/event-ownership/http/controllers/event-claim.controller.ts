import { Body, Controller, HttpCode, HttpStatus, Param, Post, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { RequestEventClaimCommand } from '../../commands/request-event-claim/request-event-claim.command';
import { VerifyEventClaimCommand } from '../../commands/verify-event-claim/verify-event-claim.command';
import { VerifyEventClaimRequestDto } from '../requests/verify-event-claim.request.dto';

@Controller('events/:eventId/claim')
@UseGuards(JwtAuthGuard)
export class EventClaimController {
    constructor(private readonly commandBus: CommandBus) {}

    @Post('request')
    @HttpCode(HttpStatus.NO_CONTENT)
    async request(
        @Param('eventId') eventId: string,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<void> {
        await this.commandBus.execute(
            new RequestEventClaimCommand({ eventId, requesterId: user.userId }),
        );
    }

    @Post('verify')
    @HttpCode(HttpStatus.NO_CONTENT)
    async verify(
        @Param('eventId') eventId: string,
        @Body() dto: VerifyEventClaimRequestDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<void> {
        await this.commandBus.execute(
            new VerifyEventClaimCommand({
                eventId,
                code: dto.code,
                requesterId: user.userId,
            }),
        );
    }
}
