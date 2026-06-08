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
import { FindGroupGuestsQuery } from '../../queries/find-group-guests/find-group-guests.query';
import { GuestResponseDto } from '../responses/guest.response.dto';

@Controller('invitation-groups/:groupId/guests')
@UseGuards(JwtAuthGuard)
export class FindGroupGuestsController {
    constructor(
        private readonly queryBus: QueryBus,
        private readonly serializer: ResourceSerializer,
    ) {}

    @Get()
    @HttpCode(HttpStatus.OK)
    @SuccessMessage('Guests retrieved successfully')
    async findAll(
        @Param('groupId') groupId: string,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<GuestResponseDto[]> {
        const guests = await this.queryBus.execute(
            new FindGroupGuestsQuery({
                groupId,
                userId: user.userId,
                workspaceId: user.workspaceId,
            }),
        );

        return this.serializer.serializeCollection(
            guests,
            GuestResponseDto,
        ) as GuestResponseDto[];
    }
}
