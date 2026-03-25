import {
    Body,
    Controller,
    Param,
    Patch,
    HttpCode,
    HttpStatus,
    UseGuards,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { UpdateEventRequestDto } from '../requests/update-event.request.dto';
import { UpdateEventCommand } from '../../commands/update-event/update-event.command';
import {
    JwtAuthGuard,
    CurrentUser,
    AuthenticatedUser,
} from '../../../shared/security';
import { SuccessMessage } from '../../../shared/http';

@Controller('events')
@UseGuards(JwtAuthGuard)
export class UpdateEventController {
    constructor(
        private readonly commandBus: CommandBus,
    ) {}

    @Patch(':id')
    @HttpCode(HttpStatus.OK)
    @SuccessMessage('Event updated successfully')
    async update(
        @Param('id') id: string,
        @Body() dto: UpdateEventRequestDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<void> {
        await this.commandBus.execute(
            new UpdateEventCommand({
                id,
                ownerId: user.userId,
                updatedById: user.userId,
                title: dto.title,
                eventType: dto.eventType,
                eventDate: dto.eventDate ? new Date(dto.eventDate) : undefined,
                locationName: dto.locationName,
                locationAddress: dto.locationAddress,
                description: dto.description,
                rsvpEnabled: dto.rsvpEnabled,
            }),
        );
    }
}
