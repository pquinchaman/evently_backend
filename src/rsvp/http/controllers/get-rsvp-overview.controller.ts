import { Controller, Get, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { AuthenticatedUser, CurrentUser, JwtAuthGuard } from '../../../shared/security';
import { SuccessMessage } from '../../../shared/http';
import { GetRsvpOverviewQuery } from '../../queries/get-rsvp-overview/get-rsvp-overview.query';
import { RsvpEventSummaryItem } from '../responses/rsvp-overview.response.dto';

@Controller('rsvp')
@UseGuards(JwtAuthGuard)
export class GetRsvpOverviewController {
    constructor(private readonly queryBus: QueryBus) {}

    @Get('overview')
    @HttpCode(HttpStatus.OK)
    @SuccessMessage('RSVP overview retrieved successfully')
    async getOverview(
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<RsvpEventSummaryItem[]> {
        return this.queryBus.execute(new GetRsvpOverviewQuery(user.workspaceId, user.userId));
    }
}
