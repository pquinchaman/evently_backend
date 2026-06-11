import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEntity } from '../domain/entities/event.entity';
import { EventShareLinkEntity } from '../domain/entities/event-share-link.entity';
// Commands
import { CreateEventHandler } from './commands/create-event/create-event.handler';
import { UpdateEventHandler } from './commands/update-event/update-event.handler';
import { PublishEventHandler } from './commands/publish-event/publish-event.handler';
import { CancelEventHandler } from './commands/cancel-event/cancel-event.handler';
import { ArchiveEventHandler } from './commands/archive-event/archive-event.handler';
import { GenerateEventShareLinkHandler } from './commands/generate-event-share-link/generate-event-share-link.handler';
import { MoveEventToWorkspaceHandler } from './commands/move-event-to-workspace/move-event-to-workspace.handler';
import { DeleteEventHandler } from './commands/delete-event/delete-event.handler';
import { BulkArchiveEventsHandler } from './commands/bulk-archive-events/bulk-archive-events.handler';
import { BulkDeleteEventsHandler } from './commands/bulk-delete-events/bulk-delete-events.handler';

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
import { GenerateEventShareLinkController } from './http/controllers/generate-event-share-link.controller';
import { MoveEventToWorkspaceController } from './http/controllers/move-event-to-workspace.controller';
import { DeleteEventController } from './http/controllers/delete-event.controller';
import { BulkArchiveEventsController } from './http/controllers/bulk-archive-events.controller';
import { BulkDeleteEventsController } from './http/controllers/bulk-delete-events.controller';

// Services
import { EventSlugService } from './services/event-slug.service';
import { EventRoleService } from './services/event-role.service';
import { EventCapabilitiesService } from './services/event-capabilities.service';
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
    GenerateEventShareLinkHandler,
    MoveEventToWorkspaceHandler,
    DeleteEventHandler,
    BulkArchiveEventsHandler,
    BulkDeleteEventsHandler,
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
    GenerateEventShareLinkController,
    MoveEventToWorkspaceController,
    DeleteEventController,
    BulkArchiveEventsController,
    BulkDeleteEventsController,
];
const Services = [EventSlugService, EventRoleService, EventCapabilitiesService, ResourceSerializer, EventAccessService];
const Resolvers = [EventSchedulePayloadResolver];

@Module({
    imports: [
        CqrsModule,
        TypeOrmModule.forFeature([EventEntity, EventShareLinkEntity]),
    ],
    controllers: [...Controllers],
    providers: [...CommandHandlers, ...QueryHandlers, ...Services, ...Resolvers],
    exports: [],
})
export class EventsModule {}
