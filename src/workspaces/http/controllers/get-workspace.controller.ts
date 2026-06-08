import { Controller, Get, NotFoundException, Param, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { ResourceSerializer } from '../../../shared/http';
import { WorkspaceAccessService } from '../../../shared/security/services/workspace-access.service';
import { FindOneWorkspaceQuery } from '../../queries/find-one-workspace/find-one-workspace.query';
import { WorkspaceResponseDto } from '../responses';

@Controller('workspaces')
@UseGuards(JwtAuthGuard)
export class GetWorkspaceController {
    constructor(
        private readonly queryBus: QueryBus,
        private readonly serializer: ResourceSerializer,
        private readonly workspaceAccess: WorkspaceAccessService,
    ) {}

    @Get(':id')
    async getOne(
        @Param('id') id: string,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<WorkspaceResponseDto> {
        const workspace = await this.queryBus.execute(
            new FindOneWorkspaceQuery({ id }),
        );

        if (!workspace) {
            throw new NotFoundException('Workspace no encontrado');
        }

        this.workspaceAccess.requireOwner(user.userId, workspace.ownerId);

        return this.serializer.serialize(workspace, WorkspaceResponseDto);
    }
}
