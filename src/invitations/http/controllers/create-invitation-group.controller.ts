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
import { CreateInvitationGroupCommand } from '../../commands/create-invitation-group/create-invitation-group.command';
import { CreateInvitationGroupRequestDto } from '../requests/create-invitation-group.request.dto';
import { InvitationGroupResponseDto } from '../responses/invitation-group.response.dto';

@Controller('events/:eventId/invitation-groups')
@UseGuards(JwtAuthGuard)
export class CreateInvitationGroupController {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly serializer: ResourceSerializer,
    ) {}

    @Post()
    @HttpCode(HttpStatus.CREATED)
    @SuccessMessage('Invitation group created successfully')
    async create(
        @Param('eventId') eventId: string,
        @Body() dto: CreateInvitationGroupRequestDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<InvitationGroupResponseDto> {
        const invitationGroup = await this.commandBus.execute(
            new CreateInvitationGroupCommand({
                eventId,
                workspaceId: user.workspaceId,
                actorUserId: user.userId,
                actorLabel: user.fullName,
                label: dto.label,
                companionLimit: dto.companionLimit,
                primaryGuest: {
                    fullName: dto.primaryGuest.fullName,
                    ageGroup: dto.primaryGuest.ageGroup,
                    email: dto.primaryGuest.email,
                    phone: dto.primaryGuest.phone,
                },
            }),
        );

        return this.serializer.serialize(
            invitationGroup,
            InvitationGroupResponseDto,
        ) as InvitationGroupResponseDto;
    }
}
