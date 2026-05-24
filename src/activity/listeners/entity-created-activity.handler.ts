import { Injectable, Logger } from '@nestjs/common';
import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { EntityCreatedEvent } from '../../shared/cqrs/activity/entity-created.event';
import { EventActivityLogService } from '../services/event-activity-log.service';

/**
 * Listener que traduce un `EntityCreatedEvent` (publicado por
 * `CreateEntityHandler` cuando el subclase declaró una activity) en una fila
 * de `event_activity`.
 *
 * A diferencia del listener de updates, no calcula diff: las creaciones
 * persisten un registro con `changes: null` y el snapshot opcional en `metadata`.
 *
 * **Nota sobre atomicidad:** ver `EntityUpdatedActivityHandler` y ADR-004.
 */
@Injectable()
@EventsHandler(EntityCreatedEvent)
export class EntityCreatedActivityHandler
    implements IEventHandler<EntityCreatedEvent<object>>
{
    private readonly logger = new Logger(EntityCreatedActivityHandler.name);

    constructor(private readonly activityLog: EventActivityLogService) {}

    async handle(event: EntityCreatedEvent<object>): Promise<void> {
        const { declaration, entityManager } = event;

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
                    changes: null,
                    metadata: declaration.snapshot ?? null,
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
                }),
            );
        } catch (err) {
            // Structured log: parsable downstream para alerting / métricas.
            // El error NO se propaga (ver ADR-004). Esto es traza de auditoría.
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
