import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEntity } from '../domain/entities/event.entity';
import { GetRsvpOverviewHandler } from './queries/get-rsvp-overview/get-rsvp-overview.handler';
import { GetRsvpOverviewController } from './http/controllers/get-rsvp-overview.controller';

@Module({
    imports: [
        CqrsModule,
        TypeOrmModule.forFeature([EventEntity]),
    ],
    controllers: [GetRsvpOverviewController],
    providers: [GetRsvpOverviewHandler],
})
export class RsvpModule {}
