import {
    Body,
    Controller,
    Param,
    Patch,
    UseGuards,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { UpdateEventRequestDto } from '../requests/update-event.request.dto';
import { UpdateEventCommand } from '../../commands/update-event/update-event.command';
import {
    JwtAuthGuard,
    CurrentUser,
    AuthenticatedUser,
} from '../../../shared/security';
import { NoContentSuccess } from '../../../shared/http';
import { EventSchedulePayloadResolver } from '../resolvers/event-schedule-payload.resolver';

/**
 * Controller para actualizar un evento existente.
 *
 * PATCH /events/:id
 *
 * Ejecuta el comando de actualización y responde con 204 No Content.
 * No devuelve el recurso actualizado; el frontend debe navegar tras guardar
 * y la pantalla destino recargará los datos.
 *
 * FLUJO ESPERADO:
 * 1. Usuario edita evento en formulario
 * 2. Frontend envía PATCH con campos modificados
 * 3. Backend ejecuta comando y responde 204
 * 4. Frontend navega a listado/dashboard
 * 5. Pantalla destino carga eventos actualizados
 *
 * IMPORTANTE: Este endpoint valida ownership - solo el propietario del evento
 * puede actualizarlo. La validación ocurre dentro del command handler.
 */
@Controller('events')
@UseGuards(JwtAuthGuard)
export class UpdateEventController {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly scheduleResolver: EventSchedulePayloadResolver,
    ) {}

    @Patch(':id')
    @NoContentSuccess()
    async update(
        @Param('id') id: string,
        @Body() dto: UpdateEventRequestDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<void> {
        // Resolver y validar el scheduling
        const schedule = this.scheduleResolver.resolveUpdate({
            startDate: dto.startDate,
            startTime: dto.startTime,
            timeZone: dto.timeZone,
            hasEndSchedule: dto.hasEndSchedule,
            endDate: dto.endDate,
            endTime: dto.endTime,
        });

        await this.commandBus.execute(
            new UpdateEventCommand({
                id,
                ownerId: user.userId,
                updatedById: user.userId,
                actorLabel: user.fullName,
                title: dto.title,
                eventType: dto.eventType,
                startsAt: schedule?.startsAt,
                endsAt: schedule?.endsAt,
                timeZone: schedule?.timeZone,
                locationName: dto.locationName,
                locationAddress: dto.locationAddress,
                description: dto.description,
                rsvpEnabled: dto.rsvpEnabled,
            }),
        );
    }
}
