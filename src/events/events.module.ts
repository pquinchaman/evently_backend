import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEntity } from '../domain/entities/event.entity';

// Commands
import { CreateEventHandler } from './commands/create-event/create-event.handler';

// Controllers
import { CreateEventController } from './http/controllers/create-event.controller';

// Services
import { EventSlugService } from './services/event-slug.service';

const CommandHandlers = [CreateEventHandler];
const Controllers = [CreateEventController];
const Services = [EventSlugService];

@Module({
    imports: [
        CqrsModule,
        TypeOrmModule.forFeature([EventEntity]),
    ],
    controllers: [...Controllers],
    providers: [...CommandHandlers, ...Services],
    exports: [],
})
export class EventsModule {}
