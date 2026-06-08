import { Body, Controller, Param, Patch, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { CurrentUser, JwtAuthGuard } from '../../../shared/security';
import { AuthenticatedUser } from '../../../shared/security/interfaces/authenticated-user.interface';
import { ResourceSerializer } from '../../../shared/http';
import { UpdateWorkspaceCommand } from '../../commands/update-workspace/update-workspace.command';
import { UpdateWorkspaceRequestDto } from '../requests/update-workspace.request.dto';
import { WorkspaceResponseDto } from '../responses';

@Controller('workspaces')
@UseGuards(JwtAuthGuard)
export class UpdateWorkspaceController {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly serializer: ResourceSerializer,
    ) {}

    @Patch(':id')
    async update(
        @Param('id') id: string,
        @Body() body: UpdateWorkspaceRequestDto,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<WorkspaceResponseDto> {
        const workspace = await this.commandBus.execute(
            new UpdateWorkspaceCommand({
                workspaceId: id,
                actorId: user.userId,
                name: body.name,
                contactEmail: body.contactEmail,
            }),
        );

        return this.serializer.serialize(workspace, WorkspaceResponseDto);
    }
}
