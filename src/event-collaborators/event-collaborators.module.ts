import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventCollaboratorInvitationEntity } from '../domain/entities/event-collaborator-invitation.entity';
import { EventCollaboratorEntity } from '../domain/entities/event-collaborator.entity';
import { EventEntity } from '../domain/entities/event.entity';
import { UserEntity } from '../domain/entities/user.entity';
import { WorkspaceMemberEntity } from '../domain/entities/workspace-member.entity';

// Commands
import { InviteEventCollaboratorHandler } from './commands/invite-event-collaborator/invite-event-collaborator.handler';
import { ResendEventCollaboratorInvitationHandler } from './commands/resend-event-collaborator-invitation/resend-event-collaborator-invitation.handler';
import { AcceptEventCollaborationHandler } from './commands/accept-event-collaboration/accept-event-collaboration.handler';
import { RejectEventCollaborationHandler } from './commands/reject-event-collaboration/reject-event-collaboration.handler';
import { RemoveEventCollaboratorHandler } from './commands/remove-event-collaborator/remove-event-collaborator.handler';
import { AssignEventToMemberHandler } from './commands/assign-event-to-member/assign-event-to-member.handler';

// Queries
import { FindEventCollaboratorsHandler } from './queries/find-event-collaborators/find-event-collaborators.handler';
import { FindInvitationByTokenHandler } from './queries/find-invitation-by-token/find-invitation-by-token.handler';

// Listeners
import { CollaboratorInvitedNotificationListener } from './listeners/collaborator-invited-notification.listener';

// Controllers
import { InviteEventCollaboratorController } from './http/controllers/invite-event-collaborator.controller';
import { ResendEventCollaboratorInvitationController } from './http/controllers/resend-event-collaborator-invitation.controller';
import { AcceptEventCollaborationController } from './http/controllers/accept-event-collaboration.controller';
import { RejectEventCollaborationController } from './http/controllers/reject-event-collaboration.controller';
import { EventCollaboratorsController } from './http/controllers/event-collaborators.controller';
import { AssignEventToMemberController } from './http/controllers/assign-event-to-member.controller';
import { GetInvitationPreviewController } from './http/controllers/get-invitation-preview.controller';

// Shared
import { EventAccessService } from '../shared/security/services/event-access.service';
import { InvitationTokenService } from '../shared/invitations';
import { ResourceSerializer } from '../shared/http/serializers/resource.serializer';
import { ActivityModule } from '../activity/activity.module';

const CommandHandlers = [
    InviteEventCollaboratorHandler,
    ResendEventCollaboratorInvitationHandler,
    AcceptEventCollaborationHandler,
    RejectEventCollaborationHandler,
    RemoveEventCollaboratorHandler,
    AssignEventToMemberHandler,
];
const QueryHandlers = [FindEventCollaboratorsHandler, FindInvitationByTokenHandler];
const Listeners = [CollaboratorInvitedNotificationListener];
const HttpControllers = [
    InviteEventCollaboratorController,
    ResendEventCollaboratorInvitationController,
    AcceptEventCollaborationController,
    RejectEventCollaborationController,
    EventCollaboratorsController,
    AssignEventToMemberController,
    GetInvitationPreviewController,
];

@Module({
    imports: [
        CqrsModule,
        TypeOrmModule.forFeature([
            EventCollaboratorInvitationEntity,
            EventCollaboratorEntity,
            EventEntity,
            UserEntity,
            WorkspaceMemberEntity,
        ]),
        ActivityModule,
    ],
    controllers: HttpControllers,
    providers: [...CommandHandlers, ...QueryHandlers, ...Listeners, EventAccessService, InvitationTokenService, ResourceSerializer],
})
export class EventCollaboratorsModule {}
