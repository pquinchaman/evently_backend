import {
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
import { PromoteGuestToContactCommand } from '../../commands/promote-guest-to-contact/promote-guest-to-contact.command';
import { GuestResponseDto } from '../responses/guest.response.dto';

@Controller('guests/:id/promote')
@UseGuards(JwtAuthGuard)
export class PromoteGuestToContactController {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly serializer: ResourceSerializer,
    ) {}

    @Patch()
    @HttpCode(HttpStatus.OK)
    @SuccessMessage('Guest promoted to group contact successfully')
    async promote(
        @Param('id') id: string,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<GuestResponseDto> {
        const guest = await this.commandBus.execute(
            new PromoteGuestToContactCommand({
                guestId: id,
                workspaceId: user.workspaceId,
                actorUserId: user.userId,
                actorLabel: user.fullName,
            }),
        );

        return this.serializer.serialize(guest, GuestResponseDto) as GuestResponseDto;
    }
}
