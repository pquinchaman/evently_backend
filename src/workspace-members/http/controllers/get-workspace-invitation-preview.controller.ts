import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ResourceSerializer } from '../../../shared/http';
import { FindWorkspaceInvitationByTokenQuery } from '../../queries/find-workspace-invitation-by-token/find-workspace-invitation-by-token.query';
import { WorkspaceInvitationPreviewResponseDto } from '../responses/workspace-invitation-preview.response.dto';

/**
 * Endpoint público — no requiere autenticación.
 * Permite consultar los detalles de una invitación de workspace antes de aceptar o rechazar.
 */
@Controller('invitations/workspace')
export class GetWorkspaceInvitationPreviewController {
    constructor(
        private readonly queryBus: QueryBus,
        private readonly serializer: ResourceSerializer,
    ) {}

    @Get(':token')
    async handle(@Param('token') token: string): Promise<WorkspaceInvitationPreviewResponseDto> {
        const invitation = await this.queryBus.execute(
            new FindWorkspaceInvitationByTokenQuery(token),
        );

        if (!invitation) {
            throw new NotFoundException('Invitación no encontrada o token inválido');
        }

        return this.serializer.serialize(invitation, WorkspaceInvitationPreviewResponseDto);
    }
}
