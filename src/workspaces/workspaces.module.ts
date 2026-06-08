import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WorkspaceEntity } from '../domain/entities/workspace.entity';
import { EventEntity } from '../domain/entities/event.entity';

// Commands
import { CreateWorkspaceHandler } from './commands/create-workspace/create-workspace.handler';
import { UpdateWorkspaceHandler } from './commands/update-workspace/update-workspace.handler';
import { DeleteWorkspaceHandler } from './commands/delete-workspace/delete-workspace.handler';

// Queries
import { FindOneWorkspaceHandler } from './queries/find-one-workspace/find-one-workspace.handler';
import { FindMyWorkspacesHandler } from './queries/find-my-workspaces/find-my-workspaces.handler';
import { FindWorkspaceDashboardHandler } from './queries/find-workspace-dashboard/find-workspace-dashboard.handler';
import { FindWorkspaceReportsHandler } from './queries/find-workspace-reports/find-workspace-reports.handler';

// Controllers
import {
    CreateTeamWorkspaceController,
    UpdateWorkspaceController,
    DeleteWorkspaceController,
    SwitchWorkspaceController,
    GetMyWorkspacesController,
    GetWorkspaceController,
    GetWorkspaceDashboardController,
    GetWorkspaceReportsController,
} from './http/controllers';

// Shared
import { WorkspaceAccessService } from '../shared/security/services/workspace-access.service';
import { WorkspaceCapabilitiesService } from './services/workspace-capabilities.service';
import { ResourceSerializer } from '../shared/http/serializers/resource.serializer';

const CommandHandlers = [CreateWorkspaceHandler, UpdateWorkspaceHandler, DeleteWorkspaceHandler];
const QueryHandlers = [FindOneWorkspaceHandler, FindMyWorkspacesHandler, FindWorkspaceDashboardHandler, FindWorkspaceReportsHandler];
const HttpControllers = [
    CreateTeamWorkspaceController,
    UpdateWorkspaceController,
    DeleteWorkspaceController,
    SwitchWorkspaceController,
    GetMyWorkspacesController,
    GetWorkspaceController,
    GetWorkspaceDashboardController,
    GetWorkspaceReportsController,
];

@Module({
    imports: [
        CqrsModule,
        TypeOrmModule.forFeature([WorkspaceEntity, EventEntity]),
    ],
    controllers: HttpControllers,
    providers: [...CommandHandlers, ...QueryHandlers, WorkspaceAccessService, WorkspaceCapabilitiesService, ResourceSerializer],
    exports: [...CommandHandlers, ...QueryHandlers],
})
export class WorkspacesModule {}
