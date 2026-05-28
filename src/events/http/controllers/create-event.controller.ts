import { Body, Controller, Post, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { CreateEventRequestDto } from '../requests/create-event.request.dto';
import { CreateEventCommand } from '../../commands/create-event/create-event.command';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { SuccessMessage } from '../../../shared/http';
import { EventSchedulePayloadResolver } from '../resolvers/event-schedule-payload.resolver';

@Controller('events')
@UseGuards(JwtAuthGuard)
export class CreateEventController {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly scheduleResolver: EventSchedulePayloadResolver,
    ) {}

    @Post()
    @HttpCode(HttpStatus.CREATED)
    @SuccessMessage('Event created successfully')
    async create(
        @Body() dto: CreateEventRequestDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<void> {
        // Resolver y validar el scheduling
        const schedule = this.scheduleResolver.resolveCreate({
            startDate: dto.startDate,
            startTime: dto.startTime,
            timeZone: dto.timeZone,
            hasEndSchedule: dto.hasEndSchedule,
            endDate: dto.endDate,
            endTime: dto.endTime,
        });

        await this.commandBus.execute(
            new CreateEventCommand({
                title: dto.title,
                description: dto.description,
                type: dto.type,
                startsAt: schedule.startsAt,
                endsAt: schedule.endsAt,
                timeZone: schedule.timeZone,
                venueName: dto.venueName,
                venueAddress: dto.venueAddress,
                canRsvp: dto.canRsvp,
                workspaceId: user.workspaceId,
                actorUserId: user.userId,
                actorLabel: user.fullName,
            }),
        );
    }
}
