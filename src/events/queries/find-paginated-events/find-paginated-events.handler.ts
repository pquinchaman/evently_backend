import { Injectable } from '@nestjs/common';
import { QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Brackets, Repository, SelectQueryBuilder } from 'typeorm';
import { EventEntity } from '../../../domain/entities/event.entity';
import { FindPaginatedEntityHandler } from '../../../shared/cqrs';
import { PaginatedResult } from '../../../shared/pagination/paginated-result.interface';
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

    protected async applyCustomFilters(
        qb: SelectQueryBuilder<EventEntity>,
        filters?: FindPaginatedEventsFilters,
    ): Promise<void> {
        if (!filters?.workspaceId) {
            qb.andWhere('1 = 0');
            return;
        }

        qb.andWhere('event.workspaceId = :workspaceId', { workspaceId: filters.workspaceId });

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

        // Filtrar por rango de fechas absoluto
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

    override async execute(query: FindPaginatedEventsQuery): Promise<PaginatedResult<EventEntity>> {
        const result = await super.execute(query);

        if (result.items.length === 0) return result;

        const eventIds = result.items.map((e) => e.id);

        const metricsRows = await this.repository.manager
            .createQueryBuilder()
            .select('ig.event_id', 'eventId')
            .addSelect('COUNT(g.id)', 'totalGuests')
            .addSelect('SUM(CASE WHEN g.is_attending = true THEN 1 ELSE 0 END)', 'confirmedCount')
            .from('invitation_groups', 'ig')
            .innerJoin('guests', 'g', 'g.invitation_group_id = ig.id AND g.removed_at IS NULL')
            .where('ig.archived_at IS NULL')
            .andWhere('ig.event_id IN (:...eventIds)', { eventIds })
            .groupBy('ig.event_id')
            .getRawMany<{ eventId: string; totalGuests: string; confirmedCount: string }>();

        const metricsMap = new Map(
            metricsRows.map((row) => [
                row.eventId,
                { totalGuests: Number(row.totalGuests), confirmedCount: Number(row.confirmedCount) },
            ]),
        );

        for (const event of result.items) {
            const m = metricsMap.get(event.id) ?? { totalGuests: 0, confirmedCount: 0 };
            (event as EventEntity & { totalGuests: number; confirmedCount: number }).totalGuests = m.totalGuests;
            (event as EventEntity & { totalGuests: number; confirmedCount: number }).confirmedCount = m.confirmedCount;
        }

        return result;
    }
}
