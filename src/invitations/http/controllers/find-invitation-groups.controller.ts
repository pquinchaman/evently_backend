import {
    Controller,
    Get,
    HttpCode,
    HttpStatus,
    Param,
    UseGuards,
} from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import {
    AuthenticatedUser,
    CurrentUser,
    JwtAuthGuard,
} from '../../../shared/security';
import { ResourceSerializer, SuccessMessage } from '../../../shared/http';
import { FindInvitationGroupsQuery } from '../../queries/find-invitation-groups/find-invitation-groups.query';
import { InvitationGroupResponseDto } from '../responses/invitation-group.response.dto';

@Controller('events/:eventId/invitation-groups')
@UseGuards(JwtAuthGuard)
export class FindInvitationGroupsController {
    constructor(
        private readonly queryBus: QueryBus,
        private readonly serializer: ResourceSerializer,
    ) {}

    @Get()
    @HttpCode(HttpStatus.OK)
    @SuccessMessage('Invitation groups retrieved successfully')
    async findAll(
        @Param('eventId') eventId: string,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<InvitationGroupResponseDto[]> {
        const invitationGroups = await this.queryBus.execute(
            new FindInvitationGroupsQuery({
                eventId,
                workspaceId: user.workspaceId,
                userId: user.userId,
            }),
        );

        return this.serializer.serializeCollection(
            invitationGroups,
            InvitationGroupResponseDto,
        ) as InvitationGroupResponseDto[];
    }
}
