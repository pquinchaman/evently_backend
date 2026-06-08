import { Controller, Get, NotFoundException, Param } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { ResourceSerializer } from '../../../shared/http';
import { FindInvitationByTokenQuery } from '../../queries/find-invitation-by-token/find-invitation-by-token.query';
import { InvitationPreviewResponseDto } from '../responses/invitation-preview.response.dto';

/**
 * Endpoint público — no requiere autenticación.
 * Permite que el invitado consulte los detalles de su invitación antes de aceptar o rechazar.
 */
@Controller('invitations/event')
export class GetInvitationPreviewController {
    constructor(
        private readonly queryBus: QueryBus,
        private readonly serializer: ResourceSerializer,
    ) {}

    @Get(':token')
    async handle(@Param('token') token: string): Promise<InvitationPreviewResponseDto> {
        const invitation = await this.queryBus.execute(
            new FindInvitationByTokenQuery(token),
        );

        if (!invitation) {
            throw new NotFoundException('Invitación no encontrada o token inválido');
        }

        return this.serializer.serialize(invitation, InvitationPreviewResponseDto);
    }
}
