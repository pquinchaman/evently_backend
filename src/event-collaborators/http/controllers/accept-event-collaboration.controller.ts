import { Body, Controller, Post } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ResourceSerializer, SuccessMessage } from '../../../shared/http';
import { AcceptEventCollaborationCommand } from '../../commands/accept-event-collaboration/accept-event-collaboration.command';
import { AcceptEventCollaborationRequestDto } from '../requests/accept-event-collaboration.request.dto';
import { AcceptEventCollaborationResponseDto } from '../responses/accept-event-collaboration.response.dto';

@Controller('invitations/event')
export class AcceptEventCollaborationController {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly serializer: ResourceSerializer,
    ) {}

    @Post('accept')
    @SuccessMessage('Invitación aceptada exitosamente')
    async accept(@Body() dto: AcceptEventCollaborationRequestDto): Promise<AcceptEventCollaborationResponseDto> {
        const result = await this.commandBus.execute(
            new AcceptEventCollaborationCommand({ token: dto.token }),
        );

        return this.serializer.serialize(result, AcceptEventCollaborationResponseDto)!;
    }
}
