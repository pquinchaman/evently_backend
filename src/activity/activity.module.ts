import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventActivityEntity } from '../domain/entities/event-activity.entity';
import { ActivityLogService } from './services/activity-log.service';
import { EntityCreatedActivityHandler } from './listeners/entity-created-activity.handler';
import { EntityUpdatedActivityHandler } from './listeners/entity-updated-activity.handler';

/**
 * Activity Module — infraestructura del timeline de actividad por evento.
 *
 * Exporta `ActivityLogService` para que otros módulos puedan registrar
 * activities sin tener que conocer el repositorio interno.
 *
 * Registra los listeners (`EntityCreatedActivityHandler`,
 * `EntityUpdatedActivityHandler`) que traducen eventos de dominio en filas
 * de `event_activity`. Como CqrsModule mantiene un único EventBus global,
 * los listeners reciben eventos publicados desde cualquier módulo de la app.
 */
@Module({
    imports: [
        CqrsModule,
        TypeOrmModule.forFeature([EventActivityEntity]),
    ],
    providers: [
        ActivityLogService,
        EntityCreatedActivityHandler,
        EntityUpdatedActivityHandler,
    ],
    exports: [ActivityLogService],
})
export class ActivityModule {}
