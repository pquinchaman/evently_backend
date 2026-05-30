import { Controller, HttpCode, HttpStatus, Param, Post, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { GenerateClientPortalTokenCommand } from '../../commands/generate-client-portal-token/generate-client-portal-token.command';
import { GenerateClientPortalTokenResult } from '../../commands/generate-client-portal-token/generate-client-portal-token.handler';

@Controller('events')
@UseGuards(JwtAuthGuard)
export class GenerateClientPortalTokenController {
    constructor(private readonly commandBus: CommandBus) {}

    @Post(':id/client-portal')
    @HttpCode(HttpStatus.CREATED)
    async generate(
        @Param('id') id: string,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<GenerateClientPortalTokenResult> {
        return this.commandBus.execute(
            new GenerateClientPortalTokenCommand({
                eventId: id,
                actorUserId: user.userId,
            }),
        );
    }
}
