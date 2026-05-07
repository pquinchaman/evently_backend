import { Body, Controller, Post, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { CreateEventRequestDto } from '../requests/create-event.request.dto';
import { CreateEventCommand } from '../../commands/create-event/create-event.command';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { SuccessMessage } from '../../../shared/http';
import { parseDateOnly } from '../../../shared/utils/date.utils';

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
    ): Promise<void> {
        await this.commandBus.execute(
            new CreateEventCommand({
                title: dto.title,
                description: dto.description,
                eventType: dto.eventType,
                eventDate: parseDateOnly(dto.eventDate),
                locationName: dto.locationName,
                locationAddress: dto.locationAddress,
                rsvpEnabled: dto.rsvpEnabled,
                ownerId: user.userId,
            }),
        );
    }
}
