import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { EntityManager, Repository } from 'typeorm';
import { EventActivityEntity } from '../../domain/entities/event-activity.entity';
import { ActivityAction } from '../../domain/enums/activity-action.enum';
import { ActivitySubjectType } from '../../domain/enums/activity-subject-type.enum';
import { EntityChanges } from '../../shared/utils/changes.utils';

/**
 * Datos requeridos para registrar una activity en el timeline.
 *
 * Los campos `actorUserId` y `subjectId` admiten `null` para casos como:
 * - Confirmaciones públicas de RSVP (sin usuario autenticado).
 * - Acciones masivas sin subject específico (importaciones, jobs).
 */
export interface ActivityLogInput {
    eventId: string;
    actorUserId: string | null;
    actorLabel: string;
    action: ActivityAction;
    subjectType: ActivitySubjectType;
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
export class ActivityLogService {
    constructor(
        @InjectRepository(EventActivityEntity)
        private readonly activityRepository: Repository<EventActivityEntity>,
    ) {}

    async log(
        input: ActivityLogInput,
        entityManager?: EntityManager,
    ): Promise<void> {
        const repository = entityManager
            ? entityManager.getRepository(EventActivityEntity)
            : this.activityRepository;

        await repository.insert({
            eventId: input.eventId,
            action: input.action,
            actorUserId: input.actorUserId,
            actorLabel: input.actorLabel,
            subjectType: input.subjectType,
            subjectId: input.subjectId,
            subjectLabel: input.subjectLabel,
            changes: input.changes ?? null,
            metadata: input.metadata ?? null,
        });
    }
}
