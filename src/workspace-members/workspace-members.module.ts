import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WorkspaceEntity } from '../domain/entities/workspace.entity';
import { WorkspaceMemberEntity } from '../domain/entities/workspace-member.entity';
import { WorkspaceMemberInvitationEntity } from '../domain/entities/workspace-member-invitation.entity';
import { UserEntity } from '../domain/entities/user.entity';
import { EventEntity } from '../domain/entities/event.entity';

// Commands
import { InviteWorkspaceMemberHandler } from './commands/invite-workspace-member/invite-workspace-member.handler';
import { ResendWorkspaceMemberInvitationHandler } from './commands/resend-workspace-member-invitation/resend-workspace-member-invitation.handler';
import { CancelWorkspaceMemberInvitationHandler } from './commands/cancel-workspace-member-invitation/cancel-workspace-member-invitation.handler';
import { AcceptWorkspaceInvitationHandler } from './commands/accept-workspace-invitation/accept-workspace-invitation.handler';
import { RejectWorkspaceInvitationHandler } from './commands/reject-workspace-invitation/reject-workspace-invitation.handler';
import { RemoveWorkspaceMemberHandler } from './commands/remove-workspace-member/remove-workspace-member.handler';
import { UpdateWorkspaceMemberRoleHandler } from './commands/update-workspace-member-role/update-workspace-member-role.handler';

// Queries
import { FindWorkspaceMembersHandler } from './queries/find-workspace-members/find-workspace-members.handler';
import { FindWorkspaceInvitationByTokenHandler } from './queries/find-workspace-invitation-by-token/find-workspace-invitation-by-token.handler';

// Listeners
import { WorkspaceMemberInvitedNotificationListener } from './listeners/workspace-member-invited-notification.listener';

// Controllers
import {
    InviteWorkspaceMemberController,
    ResendWorkspaceMemberInvitationController,
    WorkspaceMembersController,
    AcceptWorkspaceInvitationController,
    RejectWorkspaceInvitationController,
    GetWorkspaceInvitationPreviewController,
} from './http/controllers';

// Shared
import { WorkspaceAccessService } from '../shared/security/services/workspace-access.service';
import { InvitationTokenService } from '../shared/invitations';
import { ResourceSerializer } from '../shared/http';

const CommandHandlers = [
    InviteWorkspaceMemberHandler,
    ResendWorkspaceMemberInvitationHandler,
    CancelWorkspaceMemberInvitationHandler,
    AcceptWorkspaceInvitationHandler,
    RejectWorkspaceInvitationHandler,
    RemoveWorkspaceMemberHandler,
    UpdateWorkspaceMemberRoleHandler,
];
const QueryHandlers = [FindWorkspaceMembersHandler, FindWorkspaceInvitationByTokenHandler];
const Listeners = [WorkspaceMemberInvitedNotificationListener];
const HttpControllers = [
    InviteWorkspaceMemberController,
    ResendWorkspaceMemberInvitationController,
    WorkspaceMembersController,
    AcceptWorkspaceInvitationController,
    RejectWorkspaceInvitationController,
    GetWorkspaceInvitationPreviewController,
];

@Module({
    imports: [
        CqrsModule,
        TypeOrmModule.forFeature([
            WorkspaceEntity,
            WorkspaceMemberEntity,
            WorkspaceMemberInvitationEntity,
            UserEntity,
            EventEntity,
        ]),
    ],
    controllers: HttpControllers,
    providers: [
        ...CommandHandlers,
        ...QueryHandlers,
        ...Listeners,
        WorkspaceAccessService,
        InvitationTokenService,
        ResourceSerializer,
    ],
})
export class WorkspaceMembersModule {}
