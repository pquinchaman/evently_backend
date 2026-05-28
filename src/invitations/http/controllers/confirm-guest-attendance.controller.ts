import { Body, Controller, HttpCode, HttpStatus, Param, Patch, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { AuthenticatedUser, CurrentUser, JwtAuthGuard } from '../../../shared/security';
import { ResourceSerializer, SuccessMessage } from '../../../shared/http';
import { ConfirmGuestAttendanceCommand } from '../../commands/confirm-guest-attendance/confirm-guest-attendance.command';
import { ConfirmGuestAttendanceRequestDto } from '../requests/confirm-guest-attendance.request.dto';
import { GuestResponseDto } from '../responses/guest.response.dto';

@Controller('guests/:id/attendance')
@UseGuards(JwtAuthGuard)
export class ConfirmGuestAttendanceController {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly serializer: ResourceSerializer,
    ) {}

    @Patch()
    @HttpCode(HttpStatus.OK)
    @SuccessMessage('Guest attendance updated successfully')
    async confirm(
        @Param('id') id: string,
        @Body() dto: ConfirmGuestAttendanceRequestDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<GuestResponseDto> {
        const guest = await this.commandBus.execute(
            new ConfirmGuestAttendanceCommand({
                guestId: id,
                workspaceId: user.workspaceId,
                actorUserId: user.userId,
                actorLabel: user.fullName,
                isAttending: dto.isAttending,
            }),
        );

        return this.serializer.serialize(guest, GuestResponseDto) as GuestResponseDto;
    }
}
