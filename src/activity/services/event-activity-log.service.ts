import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { resolveRepository } from '../../shared/utils/repository.utils';
import { EventActivityEntity } from '../../domain/entities/event-activity.entity';
import { EventActivityAction } from '../../domain/enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../../domain/enums/event-activity-subject-type.enum';
import { EntityChanges } from '../../shared/utils/changes.utils';

/**
 * Datos requeridos para registrar una activity en el timeline.
 *
 * Los campos `actorUserId` y `subjectId` admiten `null` para casos como:
 * - Confirmaciones públicas de RSVP (sin usuario autenticado).
 * - Acciones masivas sin subject específico (importaciones, jobs).
 */
export interface EventActivityLogInput {
    eventId: string;
    actorUserId: string | null;
    actorLabel: string;
    action: EventActivityAction;
    subjectType: EventActivitySubjectType;
    subjectId: string | null;
    subjectLabel: string | null;
    changes?: EntityChanges | null;
    metadata?: Record<string, unknown> | null;
}

/**
 * Único punto de entrada para escribir en la tabla `event_activity`.
 *
 * Acepta un `EntityManager` opcional para participar en la transacción
 * del comando origen. Si no se provee, escribe con su propia conexión.
 *
 * Este servicio no calcula `changes` ni resuelve `actor_label`: los recibe
 * ya construidos. La intención es mantenerlo agnóstico al feature que
 * lo invoca (commands, listeners, jobs, etc.).
 */
@Injectable()
export class EventActivityLogService {
    constructor(
        @InjectRepository(EventActivityEntity)
        private readonly activityRepository: Repository<EventActivityEntity>,
    ) {}

    async log(
        input: EventActivityLogInput,
        entityManager?: EntityManager,
    ): Promise<void> {
        const repository = resolveRepository(this.activityRepository, entityManager);

        await repository.insert({
            eventId: input.eventId,
            actorUserId: input.actorUserId,
            actorLabel: input.actorLabel,
            action: input.action,
            subjectType: input.subjectType,
            subjectId: input.subjectId,
            subjectLabel: input.subjectLabel,
            changes: input.changes ?? null,
            metadata: input.metadata ?? null,
        });
    }
}
