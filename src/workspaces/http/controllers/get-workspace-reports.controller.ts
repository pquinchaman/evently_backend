import { Controller, Get, NotFoundException, Param, Query, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { WorkspaceAccessService } from '../../../shared/security/services/workspace-access.service';
import { WorkspaceAction } from '../../../shared/security/enums/workspace-action.enum';
import { FindOneWorkspaceQuery } from '../../queries/find-one-workspace/find-one-workspace.query';
import { FindWorkspaceReportsQuery } from '../../queries/find-workspace-reports/find-workspace-reports.query';
import { WorkspaceReportsResult } from '../../queries/find-workspace-reports/find-workspace-reports.result';

@Controller('workspaces')
@UseGuards(JwtAuthGuard)
export class GetWorkspaceReportsController {
    constructor(
        private readonly queryBus: QueryBus,
        private readonly workspaceAccess: WorkspaceAccessService,
    ) {}

    @Get(':id/reports')
    async getReports(
        @Param('id') id: string,
        @CurrentUser() user: AuthenticatedUser,
        @Query('dateFrom') dateFrom?: string,
        @Query('dateTo') dateTo?: string,
    ): Promise<WorkspaceReportsResult> {
        const workspace = await this.queryBus.execute(new FindOneWorkspaceQuery({ id }));

        if (!workspace) {
            throw new NotFoundException('Workspace no encontrado');
        }

        await this.workspaceAccess.authorize({
            userId: user.userId,
            workspace,
            action: WorkspaceAction.MANAGE_MEMBERS,
        });

        return this.queryBus.execute(new FindWorkspaceReportsQuery(id, dateFrom, dateTo));
    }
}
