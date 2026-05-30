import { Controller, Get, NotFoundException, Param, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { ResourceSerializer } from '../../../shared/http';
import { WorkspaceAccessService } from '../../../shared/security/services/workspace-access.service';
import { WorkspaceAction } from '../../../shared/security/enums/workspace-action.enum';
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

        this.workspaceAccess.assertOwnership(user.userId, workspace.ownerId, WorkspaceAction.VIEW);

        return this.serializer.serialize(workspace, WorkspaceResponseDto);
    }
}
