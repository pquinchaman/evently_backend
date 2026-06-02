import { Body, Controller, HttpCode, HttpStatus, Param, Post, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { IsOptional, IsString, MaxLength } from 'class-validator';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { GenerateEventShareLinkCommand } from '../../commands/generate-event-share-link/generate-event-share-link.command';
import { GenerateEventShareLinkResult } from '../../commands/generate-event-share-link/generate-event-share-link.handler';

class GenerateEventShareLinkDto {
    @IsOptional()
    @IsString()
    @MaxLength(500)
    organizerMessage?: string | null;
}

@Controller('events')
@UseGuards(JwtAuthGuard)
export class GenerateEventShareLinkController {
    constructor(private readonly commandBus: CommandBus) {}

    @Post(':id/share-link')
    @HttpCode(HttpStatus.CREATED)
    async generate(
        @Param('id') id: string,
        @Body() dto: GenerateEventShareLinkDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<GenerateEventShareLinkResult> {
        return this.commandBus.execute(
            new GenerateEventShareLinkCommand({
                eventId: id,
                actorUserId: user.userId,
                organizerMessage: dto.organizerMessage,
            }),
        );
    }
}
