import {
    Body,
    Controller,
    HttpCode,
    HttpStatus,
    Param,
    Post,
    UseGuards,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import {
    AuthenticatedUser,
    CurrentUser,
    JwtAuthGuard,
} from '../../../shared/security';
import { ResourceSerializer, SuccessMessage } from '../../../shared/http';
import { AddGuestCommand } from '../../commands/add-guest/add-guest.command';
import { AddGuestRequestDto } from '../requests/add-guest.request.dto';
import { GuestResponseDto } from '../responses/guest.response.dto';

@Controller('invitation-groups/:groupId/guests')
@UseGuards(JwtAuthGuard)
export class AddGuestController {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly serializer: ResourceSerializer,
    ) {}

    @Post()
    @HttpCode(HttpStatus.CREATED)
    @SuccessMessage('Guest added successfully')
    async add(
        @Param('groupId') groupId: string,
        @Body() dto: AddGuestRequestDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<GuestResponseDto> {
        const guest = await this.commandBus.execute(
            new AddGuestCommand({
                groupId,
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
