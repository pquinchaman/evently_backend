import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ActivityModule } from '../activity/activity.module';
import { EventEntity } from '../domain/entities/event.entity';
import { EventAccessService } from '../shared/security/services/event-access.service';
import { GuestEntity } from '../domain/entities/guest.entity';
import { InvitationGroupEntity } from '../domain/entities/invitation-group.entity';
import { RsvpEntity } from '../domain/entities/rsvp.entity';
import { ResourceSerializer } from '../shared/http';
// Commands
import { CreateInvitationGroupHandler } from './commands/create-invitation-group/create-invitation-group.handler';
import { UpdateInvitationGroupHandler } from './commands/update-invitation-group/update-invitation-group.handler';
import { UpdateGuestHandler } from './commands/update-guest/update-guest.handler';
import { AddGuestHandler } from './commands/add-guest/add-guest.handler';
import { PromoteGuestToContactHandler } from './commands/promote-guest-to-contact/promote-guest-to-contact.handler';
import { ConfirmGuestAttendanceHandler } from './commands/confirm-guest-attendance/confirm-guest-attendance.handler';
import { BulkDeleteInvitationGroupsHandler } from './commands/bulk-delete-invitation-groups/bulk-delete-invitation-groups.handler';

// Queries
import { FindInvitationGroupsHandler } from './queries/find-invitation-groups/find-invitation-groups.handler';
import { FindGroupGuestsHandler } from './queries/find-group-guests/find-group-guests.handler';

// Controllers
import { CreateInvitationGroupController } from './http/controllers/create-invitation-group.controller';
import { FindInvitationGroupsController } from './http/controllers/find-invitation-groups.controller';
import { UpdateInvitationGroupController } from './http/controllers/update-invitation-group.controller';
import { UpdateGuestController } from './http/controllers/update-guest.controller';
import { AddGuestController } from './http/controllers/add-guest.controller';
import { FindGroupGuestsController } from './http/controllers/find-group-guests.controller';
import { PromoteGuestToContactController } from './http/controllers/promote-guest-to-contact.controller';
import { ConfirmGuestAttendanceController } from './http/controllers/confirm-guest-attendance.controller';
import { BulkDeleteInvitationGroupsController } from './http/controllers/bulk-delete-invitation-groups.controller';

// Services
import { InvitationCodeService } from './services/invitation-code.service';

const CommandHandlers = [
    CreateInvitationGroupHandler,
    UpdateInvitationGroupHandler,
    UpdateGuestHandler,
    AddGuestHandler,
    PromoteGuestToContactHandler,
    ConfirmGuestAttendanceHandler,
    BulkDeleteInvitationGroupsHandler,
];
const QueryHandlers = [FindInvitationGroupsHandler, FindGroupGuestsHandler];
const Controllers = [
    CreateInvitationGroupController,
    FindInvitationGroupsController,
    UpdateInvitationGroupController,
    UpdateGuestController,
    AddGuestController,
    FindGroupGuestsController,
    PromoteGuestToContactController,
    ConfirmGuestAttendanceController,
    BulkDeleteInvitationGroupsController,
];
const Services = [InvitationCodeService, ResourceSerializer, EventAccessService];

@Module({
    imports: [
        CqrsModule,
        ActivityModule,
        TypeOrmModule.forFeature([
            EventEntity,
            InvitationGroupEntity,
            GuestEntity,
            RsvpEntity,
        ]),
    ],
    controllers: [...Controllers],
    providers: [...CommandHandlers, ...QueryHandlers, ...Services],
})
export class InvitationsModule {}
