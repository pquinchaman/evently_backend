import { Controller, Get, NotFoundException, Param, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { WorkspaceAccessService } from '../../../shared/security/services/workspace-access.service';
import { WorkspaceAction } from '../../../shared/security/enums/workspace-action.enum';
import { FindOneWorkspaceQuery } from '../../queries/find-one-workspace/find-one-workspace.query';
import { FindWorkspaceDashboardQuery } from '../../queries/find-workspace-dashboard/find-workspace-dashboard.query';
import { WorkspaceDashboardResult } from '../../queries/find-workspace-dashboard/find-workspace-dashboard.result';

@Controller('workspaces')
@UseGuards(JwtAuthGuard)
export class GetWorkspaceDashboardController {
    constructor(
        private readonly queryBus: QueryBus,
        private readonly workspaceAccess: WorkspaceAccessService,
    ) {}

    @Get(':id/dashboard')
    async getDashboard(
        @Param('id') id: string,
        @CurrentUser() user: AuthenticatedUser,
    ): Promise<WorkspaceDashboardResult> {
        const workspace = await this.queryBus.execute(new FindOneWorkspaceQuery({ id }));

        if (!workspace) {
            throw new NotFoundException('Workspace no encontrado');
        }

        await this.workspaceAccess.authorize({ userId: user.userId, workspace, action: WorkspaceAction.VIEW });

        return this.queryBus.execute(new FindWorkspaceDashboardQuery(id));
    }
}
