import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEntity } from '../domain/entities/event.entity';

// Commands
import { CreateEventHandler } from './commands/create-event/create-event.handler';

// Queries
import { FindPaginatedEventsHandler } from './queries/find-paginated-events/find-paginated-events.handler';

// Controllers
import { CreateEventController } from './http/controllers/create-event.controller';
import { FindPaginatedEventsController } from './http/controllers/find-paginated-events.controller';

// Services
import { EventSlugService } from './services/event-slug.service';
import { EventSerializer } from './services/event.serializer';

const CommandHandlers = [CreateEventHandler];
const QueryHandlers = [FindPaginatedEventsHandler];
const Controllers = [CreateEventController, FindPaginatedEventsController];
const Services = [EventSlugService, EventSerializer];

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
