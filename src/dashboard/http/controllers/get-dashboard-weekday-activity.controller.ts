import { Controller, Get, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { AuthenticatedUser, CurrentUser, JwtAuthGuard } from '../../../shared/security';
import { SuccessMessage } from '../../../shared/http';
import { GetDashboardWeekdayActivityQuery } from '../../queries/get-dashboard-weekday-activity/get-dashboard-weekday-activity.query';
import { WeekdayActivityPointDto } from '../responses/dashboard-weekday-activity.response.dto';

@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class GetDashboardWeekdayActivityController {
    constructor(private readonly queryBus: QueryBus) {}

    @Get('weekday-activity')
    @HttpCode(HttpStatus.OK)
    @SuccessMessage('Dashboard weekday activity retrieved successfully')
    async getWeekdayActivity(
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<WeekdayActivityPointDto[]> {
        return this.queryBus.execute(new GetDashboardWeekdayActivityQuery(user.userId));
    }
}
