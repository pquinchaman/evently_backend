import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import {
    JwtAuthGuard,
    CurrentUser,
    AuthenticatedUser,
} from '../../../shared/security';
import { SuccessMessage } from '../../../shared/http';
import { PaginatedResult } from '../../../shared/cqrs';
import { FindPaginatedEventsRequestDto } from '../requests/find-paginated-events.request.dto';
import { FindPaginatedEventsQuery } from '../../queries/find-paginated-events/find-paginated-events.query';
import { EventListItemResponseDto } from '../responses/event-list-item.response.dto';
import { EventSerializer } from '../../services/event.serializer';

@Controller('events')
@UseGuards(JwtAuthGuard)
export class FindPaginatedEventsController {
    constructor(
        private readonly queryBus: QueryBus,
        private readonly eventSerializer: EventSerializer,
    ) {}

    @Get()
    @SuccessMessage('Events retrieved successfully')
    async handle(
        @Query() dto: FindPaginatedEventsRequestDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<PaginatedResult<EventListItemResponseDto>> {
        const result = await this.queryBus.execute(
            new FindPaginatedEventsQuery({
                page: dto.page,
                limit: dto.limit,
                sortBy: dto.sortBy,
                sortOrder: dto.sortOrder,
                filters: {
                    userId: user.userId,
                    search: dto.search,
                    eventType: dto.eventType,
                    rsvpEnabled: dto.rsvpEnabled,
                },
            }),
        );

        return this.eventSerializer.serializePaginated(
            result,
            EventListItemResponseDto,
        );
    }
}
