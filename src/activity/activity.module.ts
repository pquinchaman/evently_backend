import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventActivityEntity } from '../domain/entities/event-activity.entity';
import { EventEntity } from '../domain/entities/event.entity';
import { EventActivityLogService } from './services/event-activity-log.service';
import { EventActivityCreatedHandler } from './listeners/event-activity-created.handler';
import { EventActivityUpdatedHandler } from './listeners/event-activity-updated.handler';
import { GetEventTimelineHandler } from './queries/get-event-timeline/get-event-timeline.handler';
import { GetEventTimelineController } from './http/controllers/get-event-timeline.controller';
import { EventAccessService } from '../shared/security/services/event-access.service';

/**
 * Módulo centralizado de activity logging.
 *
 * Registra los listeners que traducen eventos de dominio en registros de
 * actividad. Como CqrsModule mantiene un único EventBus global, los listeners
 * reciben eventos publicados desde cualquier módulo de la app.
 *
 * Exporta los servicios de log para módulos que necesiten registrar actividad
 * de forma directa (sin pasar por el EventBus).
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
        EventActivityCreatedHandler,
        EventActivityUpdatedHandler,
        GetEventTimelineHandler,
        EventAccessService,
    ],
    exports: [EventActivityLogService],
})
export class ActivityModule {}
