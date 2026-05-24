import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventActivityEntity } from '../domain/entities/event-activity.entity';
import { EventEntity } from '../domain/entities/event.entity';
import { EventActivityLogService } from './services/event-activity-log.service';
import { EntityCreatedActivityHandler } from './listeners/entity-created-activity.handler';
import { EntityUpdatedActivityHandler } from './listeners/entity-updated-activity.handler';
import { GetEventTimelineHandler } from './queries/get-event-timeline/get-event-timeline.handler';
import { GetEventTimelineController } from './http/controllers/get-event-timeline.controller';

/**
 * Activity Module — infraestructura del timeline de actividad por evento.
 *
 * Exporta `EventActivityLogService` para que otros módulos puedan registrar
 * activities sin tener que conocer el repositorio interno.
 *
 * Registra los listeners (`EntityCreatedActivityHandler`,
 * `EntityUpdatedActivityHandler`) que traducen eventos de dominio en filas
 * de `event_activity`. Como CqrsModule mantiene un único EventBus global,
 * los listeners reciben eventos publicados desde cualquier módulo de la app.
 *
 * Expone el endpoint `GET /events/:eventId/timeline` con paginación por cursor.
 */
@Module({
    imports: [
        CqrsModule,
        TypeOrmModule.forFeature([EventActivityEntity, EventEntity]),
    ],
    controllers: [GetEventTimelineController],
    providers: [
        EventActivityLogService,
        EntityCreatedActivityHandler,
        EntityUpdatedActivityHandler,
        GetEventTimelineHandler,
    ],
    exports: [EventActivityLogService],
})
export class EventActivityModule {}
