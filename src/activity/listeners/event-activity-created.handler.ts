import { Injectable, Logger } from '@nestjs/common';
import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { EventActivityCreatedEvent } from '../../domain/activity/event-activity-created.event';
import { EventActivityLogService } from '../services/event-activity-log.service';

/**
 * Listener que traduce un `EventActivityCreatedEvent` (publicado por command handlers
 * del dominio Evently) en una fila de `event_activity`.
 *
 * A diferencia del listener de updates, no calcula diff: las creaciones
 * persisten un registro con `changes: null` y el snapshot opcional en `metadata`.
 *
 * **Nota sobre atomicidad:** ver `EventActivityUpdatedHandler` y ADR-004.
 */
@Injectable()
@EventsHandler(EventActivityCreatedEvent)
export class EventActivityCreatedHandler
    implements IEventHandler<EventActivityCreatedEvent<object>>
{
    private readonly logger = new Logger(EventActivityCreatedHandler.name);

    constructor(private readonly activityLog: EventActivityLogService) {}

    async handle(event: EventActivityCreatedEvent<object>): Promise<void> {
        const { activityConfig, entityManager } = event;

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
                    changes: null,
                    metadata: activityConfig.snapshot ?? null,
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
                }),
            );
        } catch (err) {
            // Structured log: parsable downstream para alerting / métricas.
            // El error NO se propaga (ver ADR-004). Esto es traza de auditoría.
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
