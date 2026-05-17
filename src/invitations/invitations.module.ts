import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEntity } from '../domain/entities/event.entity';
import { GuestEntity } from '../domain/entities/guest.entity';
import { InvitationGroupEntity } from '../domain/entities/invitation-group.entity';
import { RsvpEntity } from '../domain/entities/rsvp.entity';
import { ResourceSerializer } from '../shared/http';

// Commands
import { CreateInvitationGroupHandler } from './commands/create-invitation-group/create-invitation-group.handler';
import { UpdateInvitationGroupHandler } from './commands/update-invitation-group/update-invitation-group.handler';
import { UpdateGuestHandler } from './commands/update-guest/update-guest.handler';

// Queries
import { FindInvitationGroupsHandler } from './queries/find-invitation-groups/find-invitation-groups.handler';

// Controllers
import { CreateInvitationGroupController } from './http/controllers/create-invitation-group.controller';
import { FindInvitationGroupsController } from './http/controllers/find-invitation-groups.controller';
import { UpdateInvitationGroupController } from './http/controllers/update-invitation-group.controller';
import { UpdateGuestController } from './http/controllers/update-guest.controller';

// Services
import { InvitationCodeService } from './services/invitation-code.service';

const CommandHandlers = [
    CreateInvitationGroupHandler,
    UpdateInvitationGroupHandler,
    UpdateGuestHandler,
];
const QueryHandlers = [FindInvitationGroupsHandler];
const Controllers = [
    CreateInvitationGroupController,
    FindInvitationGroupsController,
    UpdateInvitationGroupController,
    UpdateGuestController,
];
const Services = [InvitationCodeService, ResourceSerializer];

@Module({
    imports: [
        CqrsModule,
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
