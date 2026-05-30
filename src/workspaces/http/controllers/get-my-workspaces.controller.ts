import { Controller, Get, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { ResourceSerializer } from '../../../shared/http';
import { FindMyWorkspacesQuery } from '../../queries/find-my-workspaces/find-my-workspaces.query';
import { WorkspaceResponseDto } from '../responses';

@Controller('workspaces')
@UseGuards(JwtAuthGuard)
export class GetMyWorkspacesController {
    constructor(
        private readonly queryBus: QueryBus,
        private readonly serializer: ResourceSerializer,
    ) {}

    @Get('mine')
    async getMine(@CurrentUser() user: AuthenticatedUser): Promise<WorkspaceResponseDto[]> {
        const workspaces = await this.queryBus.execute(
            new FindMyWorkspacesQuery({ members: { userId: user.userId } }),
        );

        return this.serializer.serializeCollection(workspaces, WorkspaceResponseDto);
    }
}
