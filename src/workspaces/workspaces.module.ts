import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WorkspaceEntity } from '../domain/entities/workspace.entity';
import { WorkspaceMemberEntity } from '../domain/entities/workspace-member.entity';
import { CreateWorkspaceHandler } from './commands/create-workspace/create-workspace.handler';
import { FindWorkspaceHandler } from './queries/find-workspace/find-workspace.handler';

const CommandHandlers = [CreateWorkspaceHandler];
const QueryHandlers = [FindWorkspaceHandler];

@Module({
    imports: [
        CqrsModule,
        TypeOrmModule.forFeature([WorkspaceEntity, WorkspaceMemberEntity]),
    ],
    providers: [...CommandHandlers, ...QueryHandlers],
    exports: [...CommandHandlers, ...QueryHandlers],
})
export class WorkspacesModule {}
