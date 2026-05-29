import {
    Controller,
    Get,
    Param,
    UseGuards,
    NotFoundException,
} from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import {
    JwtAuthGuard,
    CurrentUser,
    AuthenticatedUser,
} from '../../../shared/security';
import { SuccessMessage, ResourceSerializer } from '../../../shared/http';
import { FindOneEventQuery } from '../../queries/find-one-event/find-one-event.query';
import { EventDetailResponseDto } from '../responses/event-detail.response.dto';
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';

/**
 * Controller para obtener el detalle de un evento por ID.
 *
 * GET /events/:id
 *
 * Devuelve la representación completa del evento, incluyendo todos los campos
 * necesarios tanto para visualización como para edición.
 *
 * IMPORTANTE: Este endpoint valida ownership - solo el propietario del evento
 * puede acceder a su detalle. Si necesitas exponer eventos públicamente
 * (por ejemplo, para invitados), crea un endpoint separado con otra lógica
 * de autorización (ej: GET /public/events/:slug).
 */
@Controller('events')
@UseGuards(JwtAuthGuard)
export class FindOneEventController {
    constructor(
        private readonly queryBus: QueryBus,
        private readonly serializer: ResourceSerializer,
        private readonly eventAccessService: EventAccessService,
    ) {}

    @Get(':id')
    @SuccessMessage('Event retrieved successfully')
    async handle(
        @Param('id') id: string,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<EventDetailResponseDto> {
        // Buscar el evento por ID
        const event = await this.queryBus.execute(
            new FindOneEventQuery({
                where: { id },
            }),
        );

        // Validar existencia
        if (!event) {
            throw new NotFoundException(`Event with id ${id} not found`);
        }

        // Validar ownership: solo miembros del workspace pueden ver el detalle
        this.eventAccessService.assertOwnership(user.workspaceId, event.workspaceId, EventAction.VIEW);

        // Serializar a DTO de respuesta
        return this.serializer.serialize(event, EventDetailResponseDto);
    }
}
