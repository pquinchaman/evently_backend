import { Injectable, Logger } from '@nestjs/common';
import { EventsHandler, IEventHandler } from '@nestjs/cqrs';
import { EntityCreatedEvent } from '../../shared/cqrs/activity/entity-created.event';
import { ActivityLogService } from '../services/activity-log.service';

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

    constructor(private readonly activityLog: ActivityLogService) {}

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
        } catch (err) {
            this.logger.error(
                `Failed to write activity log for ${declaration.subjectType}:${declaration.subjectId}`,
                err instanceof Error ? err.stack : String(err),
            );
        }
    }
}
