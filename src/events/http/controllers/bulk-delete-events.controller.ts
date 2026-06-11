import { Body, Controller, Delete, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { AuthenticatedUser, CurrentUser, JwtAuthGuard } from '../../../shared/security';
import { BulkIdsDto, BulkOperationResultDto, ResourceSerializer, SuccessMessage } from '../../../shared/http';
import { BulkDeleteEventsCommand } from '../../commands/bulk-delete-events/bulk-delete-events.command';

/**
 * DELETE /events/bulk
 *
 * Elimina permanentemente múltiples eventos en borrador.
 * Solo procesa eventos en estado DRAFT — los demás son saltados.
 * Procesa en modo best-effort y reporta cuántos fueron procesados vs saltados.
 *
 * Máximo 50 IDs por request.
 */
@Controller('events')
@UseGuards(JwtAuthGuard)
export class BulkDeleteEventsController {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly serializer: ResourceSerializer,
    ) {}

    @Delete('bulk')
    @HttpCode(HttpStatus.OK)
    @SuccessMessage('Events deleted successfully')
    async bulkDelete(
        @Body() dto: BulkIdsDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<BulkOperationResultDto> {
        const result = await this.commandBus.execute(
            new BulkDeleteEventsCommand({
                ids: dto.ids,
                workspaceId: user.workspaceId,
                actorUserId: user.userId,
            }),
        );

        return this.serializer.serialize(result, BulkOperationResultDto);
    }
}
