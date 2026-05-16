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
import { InvitationGroupListItemResponseDto } from '../responses/invitation-group-list-item.response.dto';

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
    ): Promise<InvitationGroupListItemResponseDto[]> {
        const invitationGroups = await this.queryBus.execute(
            new FindInvitationGroupsQuery({
                eventId,
                ownerId: user.userId,
            }),
        );

        return this.serializer.serializeCollection(
            invitationGroups,
            InvitationGroupListItemResponseDto,
        ) as InvitationGroupListItemResponseDto[];
    }
}
