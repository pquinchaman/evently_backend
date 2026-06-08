import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { RejectEventCollaborationCommand } from '../../commands/reject-event-collaboration/reject-event-collaboration.command';
import { RejectEventCollaborationRequestDto } from '../requests/reject-event-collaboration.request.dto';

@Controller('invitations/event')
export class RejectEventCollaborationController {
    constructor(private readonly commandBus: CommandBus) {}

    @Post('reject')
    @HttpCode(HttpStatus.NO_CONTENT)
    async reject(@Body() dto: RejectEventCollaborationRequestDto): Promise<void> {
        await this.commandBus.execute(
            new RejectEventCollaborationCommand({ token: dto.token }),
        );
    }
}
