import { Body, Controller, HttpCode, HttpStatus, Param, Post, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { AssignEventToMemberCommand } from '../../commands/assign-event-to-member/assign-event-to-member.command';
import { AssignEventToMemberRequestDto } from '../requests/assign-event-to-member.request.dto';

@Controller('events')
@UseGuards(JwtAuthGuard)
export class AssignEventToMemberController {
    constructor(private readonly commandBus: CommandBus) {}

    @Post(':id/assign')
    @HttpCode(HttpStatus.CREATED)
    async assign(
        @Param('id') eventId: string,
        @Body() dto: AssignEventToMemberRequestDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<void> {
        await this.commandBus.execute(
            new AssignEventToMemberCommand({
                eventId,
                memberId: dto.memberId,
                actorUserId: user.userId,
                actorLabel: user.fullName,
            }),
        );
    }
}
