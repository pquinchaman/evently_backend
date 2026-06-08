import { EventType } from '../../../domain/enums/event-type.enum';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { FindPaginatedEntityQueryLike } from '../../../shared/cqrs';

/**
 * Filtros personalizados para la búsqueda paginada de eventos.
 */
export interface FindPaginatedEventsFilters {
    /**
     * ID del workspace al que pertenecen los eventos propios (obligatorio)
     */
    workspaceId: string;

    /**
     * ID del usuario autenticado — incluye eventos en los que es colaborador
     */
    userId: string;

    /**
     * Texto de búsqueda (busca en título, descripción y ubicación)
     */
    search?: string;

    /**
     * Tipo de evento (wedding, birthday, etc)
     */
    type?: EventType;

    /**
     * Filtrar por estado de RSVP habilitado/deshabilitado
     */
    canRsvp?: boolean;

    /**
     * Filtrar por estado del ciclo de vida del evento
     */
    status?: EventStatus;

    /**
     * Filtrar por dimensión temporal: upcoming (startsAt > NOW()) o past (startsAt <= NOW())
     */
    period?: 'upcoming' | 'past';

    /**
     * Límite inferior del rango de fechas (YYYY-MM-DD). Se compara contra startsAt UTC >= dateFrom 00:00Z.
     */
    dateFrom?: string;

    /**
     * Límite superior del rango de fechas (YYYY-MM-DD). Se compara contra startsAt UTC <= dateTo 23:59:59Z.
     */
    dateTo?: string;
}

/**
 * Payload de la query para buscar eventos paginados.
 */
export interface FindPaginatedEventsQueryPayload {
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'ASC' | 'DESC';
    filters: FindPaginatedEventsFilters;
}

/**
 * Query para buscar eventos paginados del usuario autenticado.
 *
 * Soporta:
 * - Paginación con page y limit
 * - Ordenamiento flexible
 * - Filtros por tipo de evento, RSVP y búsqueda de texto
 * - Solo retorna eventos del usuario autenticado
 *
 * @example
 * ```typescript
 * const result = await queryBus.execute(
 *   new FindPaginatedEventsQuery({
 *     page: 1,
 *     limit: 10,
 *     filters: {
 *       workspaceId: user.workspaceId,
 *       type: EventType.WEDDING,
 *       search: 'boda'
 *     }
 *   })
 * );
 * ```
 */
export class FindPaginatedEventsQuery implements FindPaginatedEntityQueryLike {
    constructor(
        public readonly payload: Readonly<FindPaginatedEventsQueryPayload>,
    ) {}

    get page(): number | undefined {
        return this.payload.page;
    }

    get limit(): number | undefined {
        return this.payload.limit;
    }

    get sortBy(): string | undefined {
        return this.payload.sortBy;
    }

    get sortOrder(): 'ASC' | 'DESC' | undefined {
        return this.payload.sortOrder;
    }

    get filters(): FindPaginatedEventsFilters {
        return this.payload.filters;
    }
}
