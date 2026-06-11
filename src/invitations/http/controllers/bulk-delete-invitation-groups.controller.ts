import { Body, Controller, Delete, HttpCode, HttpStatus, Param, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { AuthenticatedUser, CurrentUser, JwtAuthGuard } from '../../../shared/security';
import { BulkIdsDto, BulkOperationResultDto, ResourceSerializer, SuccessMessage } from '../../../shared/http';
import { BulkDeleteInvitationGroupsCommand } from '../../commands/bulk-delete-invitation-groups/bulk-delete-invitation-groups.command';

/**
 * DELETE /events/:eventId/invitation-groups/bulk
 *
 * Elimina múltiples grupos de invitación (y sus guests) en una sola operación.
 * Requiere permiso MANAGE_GUESTS sobre el evento.
 * Solo procesa grupos que pertenezcan al evento indicado (seguridad cross-event).
 *
 * Máximo 50 IDs por request.
 */
@Controller('events/:eventId/invitation-groups')
@UseGuards(JwtAuthGuard)
export class BulkDeleteInvitationGroupsController {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly serializer: ResourceSerializer,
    ) {}

    @Delete('bulk')
    @HttpCode(HttpStatus.OK)
    @SuccessMessage('Invitation groups deleted successfully')
    async bulkDelete(
        @Param('eventId') eventId: string,
        @Body() dto: BulkIdsDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<BulkOperationResultDto> {
        const result = await this.commandBus.execute(
            new BulkDeleteInvitationGroupsCommand({
                eventId,
                ids: dto.ids,
                workspaceId: user.workspaceId,
                actorUserId: user.userId,
            }),
        );

        return this.serializer.serialize(result, BulkOperationResultDto);
    }
}
