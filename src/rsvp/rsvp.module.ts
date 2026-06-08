import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEntity } from '../domain/entities/event.entity';
import { GetRsvpOverviewHandler } from './queries/get-rsvp-overview/get-rsvp-overview.handler';
import { GetRsvpEventDetailHandler } from './queries/get-rsvp-event-detail/get-rsvp-event-detail.handler';
import { GetRsvpOverviewController } from './http/controllers/get-rsvp-overview.controller';
import { GetRsvpEventDetailController } from './http/controllers/get-rsvp-event-detail.controller';
import { EventAccessService } from '../shared/security/services/event-access.service';

@Module({
    imports: [
        CqrsModule,
        TypeOrmModule.forFeature([EventEntity]),
    ],
    controllers: [
        GetRsvpOverviewController,
        GetRsvpEventDetailController,
    ],
    providers: [
        GetRsvpOverviewHandler,
        GetRsvpEventDetailHandler,
        EventAccessService,
    ],
})
export class RsvpModule {}
