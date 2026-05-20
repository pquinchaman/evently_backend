import { Controller, Get, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { AuthenticatedUser, CurrentUser, JwtAuthGuard } from '../../../shared/security';
import { SuccessMessage } from '../../../shared/http';
import { GetDashboardResponseSpeedQuery } from '../../queries/get-dashboard-response-speed/get-dashboard-response-speed.query';
import { DashboardResponseSpeedDto } from '../responses/dashboard-response-speed.response.dto';

@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class GetDashboardResponseSpeedController {
    constructor(private readonly queryBus: QueryBus) {}

    @Get('response-speed')
    @HttpCode(HttpStatus.OK)
    @SuccessMessage('Dashboard response speed retrieved successfully')
    async getResponseSpeed(
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<DashboardResponseSpeedDto> {
        return this.queryBus.execute(new GetDashboardResponseSpeedQuery(user.userId));
    }
}
