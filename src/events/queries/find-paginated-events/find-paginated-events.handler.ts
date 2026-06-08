import { Injectable } from '@nestjs/common';
import { QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository, SelectQueryBuilder } from 'typeorm';
import { EventEntity } from '../../../domain/entities/event.entity';
import { FindPaginatedEntityHandler } from '../../../shared/cqrs';
import {
    FindPaginatedEventsFilters,
    FindPaginatedEventsQuery,
} from './find-paginated-events.query';

/**
 * Handler para ejecutar la búsqueda paginada de eventos.
 *
 * Extiende FindPaginatedEntityHandler y aplica:
 * - Filtro obligatorio por usuario autenticado
 * - Filtros opcionales por tipo de evento y RSVP
 * - Búsqueda de texto en título, descripción y ubicación
 * - Ordenamiento por defecto: fecha del evento DESC, creación DESC
 */
@Injectable()
@QueryHandler(FindPaginatedEventsQuery)
export class FindPaginatedEventsHandler extends FindPaginatedEntityHandler<
    EventEntity,
    FindPaginatedEventsFilters,
    FindPaginatedEventsQuery
> {
    constructor(
        @InjectRepository(EventEntity)
        repository: Repository<EventEntity>,
    ) {
        super(repository, 'event');
    }

    /**
     * Aplica filtros personalizados al query builder.
     *
     * Filtro obligatorio: ownerId (si no está presente, devuelve 0 resultados)
     * Filtros opcionales: type, canRsvp, search
     */
    protected async applyCustomFilters(
        qb: SelectQueryBuilder<EventEntity>,
        filters?: FindPaginatedEventsFilters,
    ): Promise<void> {
        // Validar que los identificadores del usuario estén presentes (obligatorio)
        if (!filters?.workspaceId || !filters?.userId) {
            qb.andWhere('1 = 0');
            return;
        }

        // Eventos propios (workspace) O eventos donde el usuario es colaborador activo
        qb.andWhere(
            new Brackets((subQb) => {
                subQb
                    .where('event.workspaceId = :workspaceId', { workspaceId: filters.workspaceId })
                    .orWhere(
                        `EXISTS (
                            SELECT 1 FROM event_collaborators ec
                            WHERE ec.event_id = event.id
                              AND ec.user_id = :userId
                              AND ec.deleted_at IS NULL
                        )`,
                        { userId: filters.userId },
                    );
            }),
        );

        // Filtrar por tipo de evento (opcional)
        if (filters.type) {
            qb.andWhere('event.type = :type', {
                type: filters.type,
            });
        }

        // Filtrar por RSVP habilitado/deshabilitado (opcional)
        if (typeof filters.canRsvp === 'boolean') {
            qb.andWhere('event.canRsvp = :canRsvp', {
                canRsvp: filters.canRsvp,
            });
        }

        // Filtrar por estado del ciclo de vida (opcional)
        if (filters.status) {
            qb.andWhere('event.status = :status', {
                status: filters.status,
            });
        }

        // Filtrar por dimensión temporal relativa al momento actual (opcional)
        if (filters.period === 'upcoming') {
            qb.andWhere('event.startsAt > :now', { now: new Date() });
        } else if (filters.period === 'past') {
            qb.andWhere('event.startsAt <= :now', { now: new Date() });
        }

        // Filtrar por rango de fechas absoluto (mutuamente excluyente con period en la UI)
        if (filters.dateFrom) {
            qb.andWhere('event.startsAt >= :dateFrom', {
                dateFrom: new Date(`${filters.dateFrom}T00:00:00.000Z`),
            });
        }
        if (filters.dateTo) {
            qb.andWhere('event.startsAt <= :dateTo', {
                dateTo: new Date(`${filters.dateTo}T23:59:59.999Z`),
            });
        }

        // Búsqueda de texto (opcional)
        if (filters.search) {
            qb.andWhere(
                new Brackets((subQb) => {
                    subQb
                        .where('event.title ILIKE :search', {
                            search: `%${filters.search}%`,
                        })
                        .orWhere('event.description ILIKE :search', {
                            search: `%${filters.search}%`,
                        })
                        .orWhere('event.venueName ILIKE :search', {
                            search: `%${filters.search}%`,
                        });
                }),
            );
        }
    }

    /**
     * Aplica el ordenamiento por defecto.
     *
     * Ordena por fecha del evento descendente, luego por fecha de creación descendente.
     */
    protected applyDefaultSorting(
        qb: SelectQueryBuilder<EventEntity>,
    ): void {
        qb.orderBy('event.startsAt', 'DESC').addOrderBy(
            'event.createdAt',
            'DESC',
        );
    }
}
