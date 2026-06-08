import {
    Controller,
    Param,
    Post,
    UseGuards,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { ArchiveEventCommand } from '../../commands/archive-event/archive-event.command';
import {
    JwtAuthGuard,
    CurrentUser,
    AuthenticatedUser,
} from '../../../shared/security';
import { ResourceSerializer, SuccessMessage } from '../../../shared/http';
import { EventDetailResponseDto } from '../responses/event-detail.response.dto';

/**
 * Controller para archivar un evento.
 *
 * POST /events/:id/archive
 *
 * Transiciones de estado: DRAFT/PUBLISHED/CANCELLED -> ARCHIVED
 * 
 * Devuelve el evento actualizado con el nuevo estado.
 * Solo el propietario del evento puede archivarlo.
 */
@Controller('events')
@UseGuards(JwtAuthGuard)
export class ArchiveEventController {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly resourceSerializer: ResourceSerializer,
    ) {}

    @Post(':id/archive')
    @SuccessMessage('Event archived successfully')
    async archive(
        @Param('id') id: string,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<EventDetailResponseDto> {
        const event = await this.commandBus.execute(
            new ArchiveEventCommand({
                id,
                workspaceId: user.workspaceId,
                actorUserId: user.userId,
                actorLabel: user.fullName,
            }),
        );

        return this.resourceSerializer.serialize(EventDetailResponseDto, event);
    }
}
