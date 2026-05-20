import { Controller, Get, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { AuthenticatedUser, CurrentUser, JwtAuthGuard } from '../../../shared/security';
import { SuccessMessage } from '../../../shared/http';
import { GetDashboardTrendsQuery } from '../../queries/get-dashboard-trends/get-dashboard-trends.query';
import { DashboardTrendPointDto } from '../responses/dashboard-trends.response.dto';

@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class GetDashboardTrendsController {
    constructor(private readonly queryBus: QueryBus) {}

    @Get('trends')
    @HttpCode(HttpStatus.OK)
    @SuccessMessage('Dashboard trends retrieved successfully')
    async getTrends(
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<DashboardTrendPointDto[]> {
        return this.queryBus.execute(new GetDashboardTrendsQuery(user.userId));
    }
}
