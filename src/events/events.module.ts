import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEntity } from '../domain/entities/event.entity';
import { ClientPortalTokenEntity } from '../domain/entities/client-portal-token.entity';
// Commands
import { CreateEventHandler } from './commands/create-event/create-event.handler';
import { UpdateEventHandler } from './commands/update-event/update-event.handler';
import { PublishEventHandler } from './commands/publish-event/publish-event.handler';
import { CancelEventHandler } from './commands/cancel-event/cancel-event.handler';
import { ArchiveEventHandler } from './commands/archive-event/archive-event.handler';
import { GenerateClientPortalTokenHandler } from './commands/generate-client-portal-token/generate-client-portal-token.handler';

// Queries
import { FindOneEventHandler } from './queries/find-one-event/find-one-event.handler';
import { FindPaginatedEventsHandler } from './queries/find-paginated-events/find-paginated-events.handler';

// Controllers
import { CreateEventController } from './http/controllers/create-event.controller';
import { FindOneEventController } from './http/controllers/find-one-event.controller';
import { FindPaginatedEventsController } from './http/controllers/find-paginated-events.controller';
import { UpdateEventController } from './http/controllers/update-event.controller';
import { PublishEventController } from './http/controllers/publish-event.controller';
import { CancelEventController } from './http/controllers/cancel-event.controller';
import { ArchiveEventController } from './http/controllers/archive-event.controller';
import { GenerateClientPortalTokenController } from './http/controllers/generate-client-portal-token.controller';

// Services
import { EventSlugService } from './services/event-slug.service';
import { EventRoleService } from './services/event-role.service';
import { ResourceSerializer } from '../shared/http';
import { EventAccessService } from '../shared/security/services/event-access.service';

// Resolvers
import { EventSchedulePayloadResolver } from './http/resolvers/event-schedule-payload.resolver';

const CommandHandlers = [
    CreateEventHandler,
    UpdateEventHandler,
    PublishEventHandler,
    CancelEventHandler,
    ArchiveEventHandler,
    GenerateClientPortalTokenHandler,
];
const QueryHandlers = [FindOneEventHandler, FindPaginatedEventsHandler];
const Controllers = [
    CreateEventController,
    FindOneEventController,
    FindPaginatedEventsController,
    UpdateEventController,
    PublishEventController,
    CancelEventController,
    ArchiveEventController,
    GenerateClientPortalTokenController,
];
const Services = [EventSlugService, EventRoleService, ResourceSerializer, EventAccessService];
const Resolvers = [EventSchedulePayloadResolver];

@Module({
    imports: [
        CqrsModule,
        TypeOrmModule.forFeature([EventEntity, ClientPortalTokenEntity]),
    ],
    controllers: [...Controllers],
    providers: [...CommandHandlers, ...QueryHandlers, ...Services, ...Resolvers],
    exports: [],
})
export class EventsModule {}
