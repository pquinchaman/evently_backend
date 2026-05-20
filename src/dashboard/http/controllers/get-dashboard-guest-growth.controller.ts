import { Controller, Get, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { AuthenticatedUser, CurrentUser, JwtAuthGuard } from '../../../shared/security';
import { SuccessMessage } from '../../../shared/http';
import { GetDashboardGuestGrowthQuery } from '../../queries/get-dashboard-guest-growth/get-dashboard-guest-growth.query';
import { GuestGrowthPointDto } from '../responses/dashboard-guest-growth.response.dto';

@Controller('dashboard')
@UseGuards(JwtAuthGuard)
export class GetDashboardGuestGrowthController {
    constructor(private readonly queryBus: QueryBus) {}

    @Get('guest-growth')
    @HttpCode(HttpStatus.OK)
    @SuccessMessage('Dashboard guest growth retrieved successfully')
    async getGuestGrowth(
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<GuestGrowthPointDto[]> {
        return this.queryBus.execute(new GetDashboardGuestGrowthQuery(user.userId));
    }
}
