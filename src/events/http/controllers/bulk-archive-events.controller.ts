import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { AuthenticatedUser, CurrentUser, JwtAuthGuard } from '../../../shared/security';
import { BulkIdsDto, BulkOperationResultDto, ResourceSerializer, SuccessMessage } from '../../../shared/http';
import { BulkArchiveEventsCommand } from '../../commands/bulk-archive-events/bulk-archive-events.command';

/**
 * POST /events/bulk-archive
 *
 * Archiva múltiples eventos en una sola operación.
 * Procesa en modo best-effort: archiva los válidos y reporta cuántos fueron saltados
 * (sin permiso, estado inválido, o no encontrados).
 *
 * Máximo 50 IDs por request.
 */
@Controller('events')
@UseGuards(JwtAuthGuard)
export class BulkArchiveEventsController {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly serializer: ResourceSerializer,
    ) {}

    @Post('bulk-archive')
    @HttpCode(HttpStatus.OK)
    @SuccessMessage('Events archived successfully')
    async bulkArchive(
        @Body() dto: BulkIdsDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<BulkOperationResultDto> {
        const result = await this.commandBus.execute(
            new BulkArchiveEventsCommand({
                ids: dto.ids,
                workspaceId: user.workspaceId,
                actorUserId: user.userId,
                actorLabel: user.fullName,
            }),
        );

        return this.serializer.serialize(result, BulkOperationResultDto);
    }
}
