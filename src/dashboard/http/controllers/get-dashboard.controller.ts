import { Controller, Get, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { AuthenticatedUser, CurrentUser, JwtAuthGuard } from '../../../shared/security';
import { SuccessMessage } from '../../../shared/http';
import { GetDashboardQuery } from '../../queries/get-dashboard/get-dashboard.query';
import { GetDashboardResult } from '../../queries/get-dashboard/get-dashboard.result';
import { DashboardResponseDto } from '../responses/dashboard.response.dto';

@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class GetDashboardController {
    constructor(private readonly queryBus: QueryBus) {}

    @Get()
    @HttpCode(HttpStatus.OK)
    @SuccessMessage('Dashboard retrieved successfully')
    async getDashboard(
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<DashboardResponseDto> {
        const result: GetDashboardResult = await this.queryBus.execute(
            new GetDashboardQuery(user.userId),
        );

        return {
            stats: result.stats,
            nextEvent: result.nextEvent,
            events: result.events,
        };
    }
}
