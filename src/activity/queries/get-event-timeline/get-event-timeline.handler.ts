import { Injectable, NotFoundException } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventActivityEntity } from '../../../domain/entities/event-activity.entity';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';
import { GetEventTimelineQuery } from './get-event-timeline.query';
import { GetEventTimelineResult, TimelineActivityItem } from './get-event-timeline.result';
import { decodeCursor, encodeCursor } from './timeline-cursor.util';

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

/**
 * Devuelve el timeline de un evento paginado por cursor.
 *
 * Reglas:
 * - Sólo el workspace del evento puede leer su timeline (validación explícita por workspaceId).
 * - Orden: `created_at DESC, id DESC` — newest first, con desempate estable por id.
 * - Cursor: opaco para el cliente; encodea `{createdAt, id}` del último item visto.
 * - `limit` se clampea entre 1 y `MAX_LIMIT`.
 */
@Injectable()
@QueryHandler(GetEventTimelineQuery)
export class GetEventTimelineHandler
    implements IQueryHandler<GetEventTimelineQuery, GetEventTimelineResult>
{
    constructor(
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
        @InjectRepository(EventActivityEntity)
        private readonly activityRepository: Repository<EventActivityEntity>,
        private readonly eventAccess: EventAccessService,
    ) {}

    async execute(query: GetEventTimelineQuery): Promise<GetEventTimelineResult> {
        const { eventId, actorId, workspaceId, cursor, limit } = query.payload;

        const event = await this.eventRepository.findOne({
            where: { id: eventId },
            select: { id: true, workspaceId: true },
        });

        if (!event) {
            throw new NotFoundException(`Event with id ${eventId} not found`);
        }

        await this.eventAccess.authorize({
            userId: actorId,
            event,
            action: EventAction.VIEW,
            activeWorkspaceId: workspaceId,
        });

        const effectiveLimit = this.clampLimit(limit);
        const decodedCursor = decodeCursor(cursor);

        const qb = this.activityRepository
            .createQueryBuilder('activity')
            .where('activity.eventId = :eventId', { eventId })
            .orderBy('activity.createdAt', 'DESC')
            .addOrderBy('activity.id', 'DESC')
            .limit(effectiveLimit + 1); // +1 para detectar si hay más páginas

        if (decodedCursor) {
            // (created_at, id) < (cursor.createdAt, cursor.id) — desempate por id
            qb.andWhere(
                '(activity.createdAt < :cursorCreatedAt OR (activity.createdAt = :cursorCreatedAt AND activity.id < :cursorId))',
                {
                    cursorCreatedAt: decodedCursor.createdAt,
                    cursorId: decodedCursor.id,
                },
            );
        }

        const rows = await qb.getMany();
        const hasMore = rows.length > effectiveLimit;
        const pageRows = hasMore ? rows.slice(0, effectiveLimit) : rows;

        const items: TimelineActivityItem[] = pageRows.map((row) => ({
            id: row.id,
            createdAt: row.createdAt.toISOString(),
            actor: {
                userId: row.actorUserId,
                label: row.actorLabel,
            },
            action: row.action,
            subject: {
                type: row.subjectType,
                id: row.subjectId,
                label: row.subjectLabel,
            },
            changes: row.changes,
            metadata: row.metadata,
        }));

        const nextCursor = hasMore
            ? encodeCursor({
                  createdAt: pageRows[pageRows.length - 1].createdAt.toISOString(),
                  id: pageRows[pageRows.length - 1].id,
              })
            : null;

        return { items, nextCursor };
    }

    private clampLimit(requested: number | undefined): number {
        if (requested == null) return DEFAULT_LIMIT;
        if (requested < 1) return 1;
        if (requested > MAX_LIMIT) return MAX_LIMIT;
        return Math.floor(requested);
    }
}
