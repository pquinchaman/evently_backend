import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { CurrentUser, JwtAuthGuard } from '../../../shared/security';
import { AuthenticatedUser } from '../../../shared/security/interfaces/authenticated-user.interface';
import { ResourceSerializer } from '../../../shared/http';
import { WorkspaceType } from '../../../domain/enums/workspace-type.enum';
import { CreateWorkspaceCommand } from '../../commands/create-workspace/create-workspace.command';
import { CreateTeamWorkspaceRequestDto } from '../requests/create-team-workspace.request.dto';
import { WorkspaceResponseDto } from '../responses';

@Controller('workspaces')
@UseGuards(JwtAuthGuard)
export class CreateTeamWorkspaceController {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly serializer: ResourceSerializer,
    ) {}

    @Post()
    async create(
        @Body() body: CreateTeamWorkspaceRequestDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<WorkspaceResponseDto> {
        const workspace = await this.commandBus.execute(
            new CreateWorkspaceCommand({
                ownerId: user.userId,
                name: body.name,
                type: WorkspaceType.TEAM,
                contactEmail: body.contactEmail,
            }),
        );

        return this.serializer.serialize(workspace, WorkspaceResponseDto);
    }
}
