import { Controller, Get, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { ResourceSerializer } from '../../../shared/http';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { FindMyWorkspacesQuery } from '../../queries/find-my-workspaces/find-my-workspaces.query';
import { WorkspaceCapabilitiesService } from '../../services/workspace-capabilities.service';
import { WorkspaceResponseDto } from '../responses';

@Controller('workspaces')
@UseGuards(JwtAuthGuard)
export class GetMyWorkspacesController {
    constructor(
        private readonly queryBus: QueryBus,
        private readonly serializer: ResourceSerializer,
        private readonly capabilitiesService: WorkspaceCapabilitiesService,
    ) {}

    @Get('mine')
    async getMine(@CurrentUser() user: AuthenticatedUser): Promise<WorkspaceResponseDto[]> {
        const workspaces: WorkspaceEntity[] = await this.queryBus.execute(
            new FindMyWorkspacesQuery({ members: { userId: user.userId } }),
        );

        const items = workspaces.map((ws) => ({
            ...ws,
            capabilities: this.capabilitiesService.forUser(ws, user.userId),
        }));

        return this.serializer.serializeCollection(items, WorkspaceResponseDto);
    }
}
