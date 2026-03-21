import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEntity } from '../domain/entities/event.entity';

// Commands
import { CreateEventHandler } from './commands/create-event/create-event.handler';
import { UpdateEventHandler } from './commands/update-event/update-event.handler';

// Queries
import { FindPaginatedEventsHandler } from './queries/find-paginated-events/find-paginated-events.handler';

// Controllers
import { CreateEventController } from './http/controllers/create-event.controller';
import { FindPaginatedEventsController } from './http/controllers/find-paginated-events.controller';
import { UpdateEventController } from './http/controllers/update-event.controller';

// Services
import { EventSlugService } from './services/event-slug.service';
import { ResourceSerializer } from '../shared/http';

const CommandHandlers = [CreateEventHandler, UpdateEventHandler];
const QueryHandlers = [FindPaginatedEventsHandler];
const Controllers = [CreateEventController, FindPaginatedEventsController, UpdateEventController];
const Services = [EventSlugService, ResourceSerializer];

@Module({
    imports: [
        CqrsModule,
        TypeOrmModule.forFeature([EventEntity]),
    ],
    controllers: [...Controllers],
    providers: [...CommandHandlers, ...QueryHandlers, ...Services],
    exports: [],
})
export class EventsModule {}
