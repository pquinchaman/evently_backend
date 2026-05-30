import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WorkspaceEntity } from '../domain/entities/workspace.entity';
import { WorkspaceMemberEntity } from '../domain/entities/workspace-member.entity';
import { WorkspaceMemberInvitationEntity } from '../domain/entities/workspace-member-invitation.entity';
import { UserEntity } from '../domain/entities/user.entity';

// Commands
import { InviteWorkspaceMemberHandler } from './commands/invite-workspace-member/invite-workspace-member.handler';
import { AcceptWorkspaceInvitationHandler } from './commands/accept-workspace-invitation/accept-workspace-invitation.handler';
import { RejectWorkspaceInvitationHandler } from './commands/reject-workspace-invitation/reject-workspace-invitation.handler';
import { RemoveWorkspaceMemberHandler } from './commands/remove-workspace-member/remove-workspace-member.handler';
import { UpdateWorkspaceMemberRoleHandler } from './commands/update-workspace-member-role/update-workspace-member-role.handler';

// Queries
import { FindWorkspaceMembersHandler } from './queries/find-workspace-members/find-workspace-members.handler';

// Listeners
import { WorkspaceMemberInvitedNotificationListener } from './listeners/workspace-member-invited-notification.listener';

// Controllers
import {
    InviteWorkspaceMemberController,
    WorkspaceMembersController,
    AcceptWorkspaceInvitationController,
    RejectWorkspaceInvitationController,
} from './http/controllers';

// Shared
import { WorkspaceAccessService } from '../shared/security/services/workspace-access.service';
import { InvitationTokenService } from '../shared/invitations';

const CommandHandlers = [
    InviteWorkspaceMemberHandler,
    AcceptWorkspaceInvitationHandler,
    RejectWorkspaceInvitationHandler,
    RemoveWorkspaceMemberHandler,
    UpdateWorkspaceMemberRoleHandler,
];
const QueryHandlers = [FindWorkspaceMembersHandler];
const Listeners = [WorkspaceMemberInvitedNotificationListener];
const HttpControllers = [
    InviteWorkspaceMemberController,
    WorkspaceMembersController,
    AcceptWorkspaceInvitationController,
    RejectWorkspaceInvitationController,
];

@Module({
    imports: [
        CqrsModule,
        TypeOrmModule.forFeature([
            WorkspaceEntity,
            WorkspaceMemberEntity,
            WorkspaceMemberInvitationEntity,
            UserEntity,
        ]),
    ],
    controllers: HttpControllers,
    providers: [
        ...CommandHandlers,
        ...QueryHandlers,
        ...Listeners,
        WorkspaceAccessService,
        InvitationTokenService,
    ],
})
export class WorkspaceMembersModule {}
