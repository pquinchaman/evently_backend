import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import {
    AuthenticatedUser,
    CurrentUser,
    JwtAuthGuard,
} from '../../../shared/security';
import { SuccessMessage } from '../../../shared/http';
import { GetEventTimelineRequestDto } from '../requests/get-event-timeline.request.dto';
import { GetEventTimelineQuery } from '../../queries/get-event-timeline/get-event-timeline.query';
import { GetEventTimelineResult } from '../../queries/get-event-timeline/get-event-timeline.result';

/**
 * GET /events/:eventId/timeline
 *
 * Retorna el timeline de actividad del evento paginado por cursor.
 *
 * Sólo el workspace del evento puede leerlo: la validación ocurre en el
 * query handler comparando workspaceId. El cursor es opaco para el cliente —
 * se devuelve como string y se reenvía tal cual para la siguiente página.
 */
@Controller('events/:eventId/timeline')
@UseGuards(JwtAuthGuard)
export class GetEventTimelineController {
    constructor(private readonly queryBus: QueryBus) {}

    @Get()
    @SuccessMessage('Timeline retrieved successfully')
    async handle(
        @Param('eventId') eventId: string,
        @Query() dto: GetEventTimelineRequestDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<GetEventTimelineResult> {
        return this.queryBus.execute(
            new GetEventTimelineQuery({
                eventId,
                actorId: user.userId,
                workspaceId: user.workspaceId,
                cursor: dto.cursor,
                limit: dto.limit,
            }),
        );
    }
}
