import {
    Controller,
    Param,
    Post,
    UseGuards,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { CancelEventCommand } from '../../commands/cancel-event/cancel-event.command';
import {
    JwtAuthGuard,
    CurrentUser,
    AuthenticatedUser,
} from '../../../shared/security';
import { ResourceSerializer, SuccessMessage } from '../../../shared/http';
import { EventDetailResponseDto } from '../responses/event-detail.response.dto';

/**
 * Controller para cancelar un evento.
 *
 * POST /events/:id/cancel
 *
 * Transición de estado: PUBLISHED -> CANCELLED
 * 
 * Devuelve el evento actualizado con el nuevo estado.
 * Solo el propietario del evento puede cancelarlo.
 */
@Controller('events')
@UseGuards(JwtAuthGuard)
export class CancelEventController {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly resourceSerializer: ResourceSerializer,
    ) {}

    @Post(':id/cancel')
    @SuccessMessage('Event cancelled successfully')
    async cancel(
        @Param('id') id: string,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<EventDetailResponseDto> {
        const event = await this.commandBus.execute(
            new CancelEventCommand({
                id,
                workspaceId: user.workspaceId,
                actorUserId: user.userId,
                actorLabel: user.fullName,
            }),
        );

        return this.resourceSerializer.serialize(EventDetailResponseDto, event);
    }
}
