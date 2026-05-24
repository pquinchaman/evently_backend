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
import { UpdateInvitationGroupCommand } from '../../commands/update-invitation-group/update-invitation-group.command';
import { UpdateInvitationGroupRequestDto } from '../requests/update-invitation-group.request.dto';
import { InvitationGroupResponseDto } from '../responses/invitation-group.response.dto';

@Controller('invitation-groups/:id')
@UseGuards(JwtAuthGuard)
export class UpdateInvitationGroupController {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly serializer: ResourceSerializer,
    ) {}

    @Patch()
    @HttpCode(HttpStatus.OK)
    @SuccessMessage('Invitation group updated successfully')
    async update(
        @Param('id') id: string,
        @Body() dto: UpdateInvitationGroupRequestDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<InvitationGroupResponseDto> {
        const invitationGroup = await this.commandBus.execute(
            new UpdateInvitationGroupCommand({
                id,
                ownerId: user.userId,
                actorLabel: user.fullName,
                invitationLabel: dto.invitationLabel,
                openCompanionCapacity: dto.openCompanionCapacity,
            }),
        );

        return this.serializer.serialize(
            invitationGroup,
            InvitationGroupResponseDto,
        ) as InvitationGroupResponseDto;
    }
}
