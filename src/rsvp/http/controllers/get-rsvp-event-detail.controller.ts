import { Controller, Get, HttpCode, HttpStatus, Param, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { AuthenticatedUser, CurrentUser, JwtAuthGuard } from '../../../shared/security';
import { SuccessMessage } from '../../../shared/http';
import { GetRsvpEventDetailQuery } from '../../queries/get-rsvp-event-detail/get-rsvp-event-detail.query';
import { RsvpEventDetailItem } from '../responses/rsvp-overview.response.dto';

@Controller('rsvp')
@UseGuards(JwtAuthGuard)
export class GetRsvpEventDetailController {
    constructor(private readonly queryBus: QueryBus) {}

    @Get('overview/:eventId')
    @HttpCode(HttpStatus.OK)
    @SuccessMessage('RSVP event detail retrieved successfully')
    async getEventDetail(
        @Param('eventId') eventId: string,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<RsvpEventDetailItem> {
        return this.queryBus.execute(
            new GetRsvpEventDetailQuery(eventId, user.workspaceId, user.userId),
        );
    }
}
