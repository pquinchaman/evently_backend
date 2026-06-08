import { Controller, Delete, HttpCode, HttpStatus, Param, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { DeleteEventCommand } from '../../commands/delete-event/delete-event.command';

/**
 * DELETE /events/:id
 *
 * Elimina permanentemente un evento. Solo el owner del workspace puede hacerlo
 * y únicamente cuando el evento está en estado DRAFT. Eventos publicados,
 * cancelados o archivados deben usar los flujos de ciclo de vida correspondientes.
 *
 * Retorna 204 sin body.
 */
@Controller('events')
@UseGuards(JwtAuthGuard)
export class DeleteEventController {
    constructor(private readonly commandBus: CommandBus) {}

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    async delete(
        @Param('id') id: string,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<void> {
        await this.commandBus.execute(
            new DeleteEventCommand({
                id,
                workspaceId: user.workspaceId,
                actorUserId: user.userId,
            }),
        );
    }
}
