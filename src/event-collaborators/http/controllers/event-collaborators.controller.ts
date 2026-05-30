import { Controller, Delete, Get, Param, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { ResourceSerializer } from '../../../shared/http';
import { RemoveEventCollaboratorCommand } from '../../commands/remove-event-collaborator/remove-event-collaborator.command';
import { FindEventCollaboratorsQuery } from '../../queries/find-event-collaborators/find-event-collaborators.query';
import { EventCollaboratorResponseDto } from '../responses/event-collaborator.response.dto';

@Controller('events/:eventId/collaborators')
@UseGuards(JwtAuthGuard)
export class EventCollaboratorsController {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly queryBus: QueryBus,
        private readonly serializer: ResourceSerializer,
    ) {}

    @Get()
    async findAll(
        @Param('eventId') eventId: string,
    ): Promise<EventCollaboratorResponseDto[]> {
        const collaborators = await this.queryBus.execute(
            new FindEventCollaboratorsQuery({ eventId }),
        );
        return this.serializer.serializeCollection(collaborators, EventCollaboratorResponseDto);
    }

    @Delete(':collaboratorId')
    async remove(
        @Param('collaboratorId') collaboratorId: string,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<void> {
        await this.commandBus.execute(
            new RemoveEventCollaboratorCommand({
                collaboratorId,
                actorUserId: user.userId,
                actorWorkspaceId: user.workspaceId,
            }),
        );
    }
}
