import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WorkspaceEntity } from '../domain/entities/workspace.entity';
import { WorkspaceMemberEntity } from '../domain/entities/workspace-member.entity';

// Commands
import { CreateWorkspaceHandler } from './commands/create-workspace/create-workspace.handler';
import { UpdateWorkspaceHandler } from './commands/update-workspace/update-workspace.handler';

// Queries
import { FindOneWorkspaceHandler } from './queries/find-one-workspace/find-one-workspace.handler';
import { FindMyWorkspacesHandler } from './queries/find-my-workspaces/find-my-workspaces.handler';

// Controllers
import {
    CreateTeamWorkspaceController,
    UpdateWorkspaceController,
    SwitchWorkspaceController,
    GetWorkspaceController,
    GetMyWorkspacesController,
} from './http/controllers';

// Shared
import { WorkspaceAccessService } from '../shared/security/services/workspace-access.service';
import { ResourceSerializer } from '../shared/http/serializers/resource.serializer';

const CommandHandlers = [CreateWorkspaceHandler, UpdateWorkspaceHandler];
const QueryHandlers = [FindOneWorkspaceHandler, FindMyWorkspacesHandler];
const HttpControllers = [
    CreateTeamWorkspaceController,
    UpdateWorkspaceController,
    SwitchWorkspaceController,
    GetMyWorkspacesController,
    GetWorkspaceController,
];

@Module({
    imports: [
        CqrsModule,
        TypeOrmModule.forFeature([WorkspaceEntity, WorkspaceMemberEntity]),
    ],
    controllers: HttpControllers,
    providers: [...CommandHandlers, ...QueryHandlers, WorkspaceAccessService, ResourceSerializer],
    exports: [...CommandHandlers, ...QueryHandlers],
})
export class WorkspacesModule {}
