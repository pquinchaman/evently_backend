import {
    Controller,
    Param,
    Post,
    UseGuards,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { PublishEventCommand } from '../../commands/publish-event/publish-event.command';
import {
    JwtAuthGuard,
    CurrentUser,
    AuthenticatedUser,
} from '../../../shared/security';
import { ResourceSerializer, SuccessMessage } from '../../../shared/http';
import { EventDetailResponseDto } from '../responses/event-detail.response.dto';

/**
 * Controller para publicar un evento.
 *
 * POST /events/:id/publish
 *
 * Transición de estado: DRAFT -> PUBLISHED
 * 
 * Devuelve el evento actualizado con el nuevo estado.
 * Solo el propietario del evento puede publicarlo.
 */
@Controller('events')
@UseGuards(JwtAuthGuard)
export class PublishEventController {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly resourceSerializer: ResourceSerializer,
    ) {}

    @Post(':id/publish')
    @SuccessMessage('Event published successfully')
    async publish(
        @Param('id') id: string,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<EventDetailResponseDto> {
        const event = await this.commandBus.execute(
            new PublishEventCommand({
                id,
                workspaceId: user.workspaceId,
                actorUserId: user.userId,
                actorLabel: user.fullName,
            }),
        );

        return this.resourceSerializer.serialize(EventDetailResponseDto, event);
    }
}
