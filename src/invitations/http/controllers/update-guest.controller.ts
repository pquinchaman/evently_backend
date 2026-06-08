import {
    Body,
    Controller,
    HttpCode,
    HttpStatus,
    Param,
    Patch,
    UseGuards,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import {
    AuthenticatedUser,
    CurrentUser,
    JwtAuthGuard,
} from '../../../shared/security';
import { ResourceSerializer, SuccessMessage } from '../../../shared/http';
import { UpdateGuestCommand } from '../../commands/update-guest/update-guest.command';
import { UpdateGuestRequestDto } from '../requests/update-guest.request.dto';
import { GuestResponseDto } from '../responses/guest.response.dto';

@Controller('guests/:id')
@UseGuards(JwtAuthGuard)
export class UpdateGuestController {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly serializer: ResourceSerializer,
    ) {}

    @Patch()
    @HttpCode(HttpStatus.OK)
    @SuccessMessage('Guest updated successfully')
    async update(
        @Param('id') id: string,
        @Body() dto: UpdateGuestRequestDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<GuestResponseDto> {
        const guest = await this.commandBus.execute(
            new UpdateGuestCommand({
                id,
                workspaceId: user.workspaceId,
                actorUserId: user.userId,
                actorLabel: user.fullName,
                fullName: dto.fullName,
                ageGroup: dto.ageGroup,
                email: dto.email,
                phone: dto.phone,
            }),
        );

        return this.serializer.serialize(guest, GuestResponseDto) as GuestResponseDto;
    }
}
