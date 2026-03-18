import { Body, Controller, Post, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { CreateEventRequestDto } from '../requests/create-event.request.dto';
import { CreateEventResponseDto } from '../responses/create-event.response.dto';
import { CreateEventCommand } from '../../commands/create-event/create-event.command';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { SuccessMessage } from '../../../shared/http';

@Controller('events')
@UseGuards(JwtAuthGuard)
export class CreateEventController {
    constructor(private readonly commandBus: CommandBus) {}

    @Post()
    @HttpCode(HttpStatus.CREATED)
    @SuccessMessage('Event created successfully')
    async create(
        @Body() dto: CreateEventRequestDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<CreateEventResponseDto> {
        const event = await this.commandBus.execute(
            new CreateEventCommand({
                title: dto.title,
                description: dto.description,
                eventType: dto.eventType,
                eventDate: new Date(dto.eventDate),
                locationName: dto.locationName,
                locationAddress: dto.locationAddress,
                rsvpEnabled: dto.rsvpEnabled,
                userId: user.userId,
            }),
        );

        return {
            id: event.id,
            title: event.title,
            slug: event.slug,
            eventType: event.eventType,
            eventDate: event.eventDate,
            locationName: event.locationName,
            locationAddress: event.locationAddress,
            description: event.description,
            rsvpEnabled: event.rsvpEnabled,
            userId: event.userId,
            createdAt: event.createdAt,
        };
    }
}
