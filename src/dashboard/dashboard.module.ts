import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEntity } from '../domain/entities/event.entity';
import { RsvpEntity } from '../domain/entities/rsvp.entity';
import { GuestEntity } from '../domain/entities/guest.entity';
import { GetDashboardHandler } from './queries/get-dashboard/get-dashboard.handler';
import { GetDashboardTrendsHandler } from './queries/get-dashboard-trends/get-dashboard-trends.handler';
import { GetDashboardResponseSpeedHandler } from './queries/get-dashboard-response-speed/get-dashboard-response-speed.handler';
import { GetDashboardWeekdayActivityHandler } from './queries/get-dashboard-weekday-activity/get-dashboard-weekday-activity.handler';
import { GetDashboardGuestGrowthHandler } from './queries/get-dashboard-guest-growth/get-dashboard-guest-growth.handler';
import { GetDashboardController } from './http/controllers/get-dashboard.controller';
import { GetDashboardTrendsController } from './http/controllers/get-dashboard-trends.controller';
import { GetDashboardResponseSpeedController } from './http/controllers/get-dashboard-response-speed.controller';
import { GetDashboardWeekdayActivityController } from './http/controllers/get-dashboard-weekday-activity.controller';
import { GetDashboardGuestGrowthController } from './http/controllers/get-dashboard-guest-growth.controller';

@Module({
    imports: [
        CqrsModule,
        TypeOrmModule.forFeature([EventEntity, RsvpEntity, GuestEntity]),
    ],
    controllers: [
        GetDashboardController,
        GetDashboardTrendsController,
        GetDashboardResponseSpeedController,
        GetDashboardWeekdayActivityController,
        GetDashboardGuestGrowthController,
    ],
    providers: [
        GetDashboardHandler,
        GetDashboardTrendsHandler,
        GetDashboardResponseSpeedHandler,
        GetDashboardWeekdayActivityHandler,
        GetDashboardGuestGrowthHandler,
    ],
})
export class DashboardModule {}
