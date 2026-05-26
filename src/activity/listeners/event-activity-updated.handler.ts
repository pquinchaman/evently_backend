import { Injectable, Logger } from '@nestjs/common';
import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { EventActivityUpdatedEvent } from '../../domain/activity/event-activity-updated.event';
import { computeChanges } from '../../shared/utils/changes.utils';
import { EventActivityLogService } from '../services/event-activity-log.service';

/**
 * Listener que traduce un `EventActivityUpdatedEvent` (publicado por command handlers
 * del dominio Evently) en una fila de `event_activity`.
 *
 * Responsabilidades:
 * - Calcular el diff entre `before` y `after` usando `trackableFields`.
 * - Si no hubo cambios reales, no escribir nada.
 * - Persistir la activity usando el `EntityManager` del comando origen.
 *
 * **Nota sobre atomicidad:** `EventBus.publish()` de NestJS CQRS no espera
 * a los handlers async. Si la escritura del log falla, el comando origen
 * ya retornó al cliente; el error se loguea pero no se propaga. Esto es
 * un trade-off aceptado para el volumen B2C actual; ver ADR-004.
 */
@Injectable()
@EventsHandler(EventActivityUpdatedEvent)
export class EventActivityUpdatedHandler
    implements IEventHandler<EventActivityUpdatedEvent<object>>
{
    private readonly logger = new Logger(EventActivityUpdatedHandler.name);

    constructor(private readonly activityLog: EventActivityLogService) {}

    async handle(event: EventActivityUpdatedEvent<object>): Promise<void> {
        const { before, after, activityConfig, entityManager } = event;

        const changes = computeChanges(
            before,
            after,
            activityConfig.trackableFields as ReadonlyArray<keyof object>,
        );

        if (Object.keys(changes).length === 0) {
            return;
        }

        try {
            await this.activityLog.log(
                {
                    eventId: activityConfig.eventId,
                    actorUserId: activityConfig.actorUserId,
                    actorLabel: activityConfig.actorLabel,
                    action: activityConfig.action,
                    subjectType: activityConfig.subjectType,
                    subjectId: activityConfig.subjectId,
                    subjectLabel: activityConfig.subjectLabel,
                    changes,
                },
                entityManager,
            );

            this.logger.debug(
                JSON.stringify({
                    event: 'activity_log_written',
                    eventId: activityConfig.eventId,
                    action: activityConfig.action,
                    subjectType: activityConfig.subjectType,
                    subjectId: activityConfig.subjectId,
                    changedFields: Object.keys(changes),
                }),
            );
        } catch (err) {
            // Structured log: parsable downstream para alerting / métricas.
            // El error NO se propaga porque NestJS `EventBus.publish()` ya retornó
            // al command handler (ver ADR-004). Esto es traza de auditoría.
            this.logger.error(
                JSON.stringify({
                    event: 'activity_log_failed',
                    eventId: activityConfig.eventId,
                    action: activityConfig.action,
                    subjectType: activityConfig.subjectType,
                    subjectId: activityConfig.subjectId,
                    actorUserId: activityConfig.actorUserId,
                    error: err instanceof Error ? err.message : String(err),
                }),
                err instanceof Error ? err.stack : undefined,
            );
        }
    }
}
