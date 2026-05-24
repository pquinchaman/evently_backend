import { Injectable, Logger } from '@nestjs/common';
import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { EntityUpdatedEvent } from '../../shared/cqrs/activity/entity-updated.event';
import { computeChanges } from '../../shared/utils/changes.utils';
import { EventActivityLogService } from '../services/event-activity-log.service';

/**
 * Listener que traduce un `EntityUpdatedEvent` (publicado por
 * `UpdateEntityHandler` cuando el subclase declaró una activity) en una fila
 * de `event_activity`.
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
@EventsHandler(EntityUpdatedEvent)
export class EntityUpdatedActivityHandler
    implements IEventHandler<EntityUpdatedEvent<object>>
{
    private readonly logger = new Logger(EntityUpdatedActivityHandler.name);

    constructor(private readonly activityLog: EventActivityLogService) {}

    async handle(event: EntityUpdatedEvent<object>): Promise<void> {
        const { before, after, declaration, entityManager } = event;

        const changes = computeChanges(
            before,
            after,
            declaration.trackableFields as ReadonlyArray<keyof object>,
        );

        if (Object.keys(changes).length === 0) {
            return;
        }

        try {
            await this.activityLog.log(
                {
                    eventId: declaration.eventId,
                    actorUserId: declaration.actorUserId,
                    actorLabel: declaration.actorLabel,
                    action: declaration.action,
                    subjectType: declaration.subjectType,
                    subjectId: declaration.subjectId,
                    subjectLabel: declaration.subjectLabel,
                    changes,
                },
                entityManager,
            );

            this.logger.debug(
                JSON.stringify({
                    event: 'activity_log_written',
                    eventId: declaration.eventId,
                    action: declaration.action,
                    subjectType: declaration.subjectType,
                    subjectId: declaration.subjectId,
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
                    eventId: declaration.eventId,
                    action: declaration.action,
                    subjectType: declaration.subjectType,
                    subjectId: declaration.subjectId,
                    actorUserId: declaration.actorUserId,
                    error: err instanceof Error ? err.message : String(err),
                }),
                err instanceof Error ? err.stack : undefined,
            );
        }
    }
}
