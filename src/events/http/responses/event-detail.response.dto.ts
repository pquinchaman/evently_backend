import { Expose, Transform, Type } from 'class-transformer';
import { calculateDaysRemaining } from '../../../shared/utils/scheduling.utils';
import { EventViewerResponseDto } from './event-viewer.response.dto';

/**
 * DTO de respuesta para el detalle completo de un evento.
 *
 * Este DTO representa la vista canónica del evento para el organizador.
 * Incluye todos los campos necesarios para:
 * - Mostrar el detalle del evento en pantallas de lectura
 * - Hidratar formularios de edición
 * - Proporcionar contexto del evento para operaciones relacionadas
 *
 * El mismo DTO sirve tanto para lectura como para poblar el formulario de edición,
 * evitando la necesidad de tener múltiples representaciones del mismo recurso.
 *
 * FILOSOFÍA: Un recurso, un contrato. Si la pantalla de edición necesita
 * metadata adicional que no pertenece al recurso event (catálogos, permisos, etc.),
 * esos datos deben venir de un endpoint separado (ej: GET /events/:id/edit-context).
 */
export class EventDetailResponseDto {
    /**
     * ID único del evento (UUID)
     */
    @Expose()
    id: string;

    /**
     * Título del evento
     */
    @Expose()
    title: string;

    /**
     * Slug único para URLs amigables
     */
    @Expose()
    slug: string;

    /**
     * Tipo de evento (wedding, birthday, corporate, etc.)
     */
    @Expose()
    type: string;

    /**
     * Estado del evento (draft, published, cancelled, archived)
     */
    @Expose()
    status: string;

    /**
     * Instante de inicio del evento en UTC (ISO 8601)
     */
    @Expose()
    @Transform(({ value }) => {
        if (!value) return null;
        if (typeof value === 'string') return value;
        if (value instanceof Date) return value.toISOString();
        return value;
    })
    startsAt: string;

    /**
     * Instante de fin del evento en UTC (ISO 8601), si está definido
     */
    @Expose()
    @Transform(({ value }) => {
        if (!value) return null;
        if (typeof value === 'string') return value;
        if (value instanceof Date) return value.toISOString();
        return value;
    })
    endsAt: string | null;

    /**
     * Zona horaria IANA del evento
     */
    @Expose()
    timeZone: string;

    /**
     * Nombre del lugar del evento
     */
    @Expose()
    venueName: string | null;

    /**
     * Dirección del lugar del evento
     */
    @Expose()
    venueAddress: string | null;

    /**
     * Descripción del evento
     */
    @Expose()
    description: string | null;

    /**
     * Indica si el RSVP está habilitado para este evento
     */
    @Expose()
    canRsvp: boolean;

    /**
     * Fecha de creación del evento
     */
    @Expose()
    @Transform(({ value }) => {
        if (!value) return null;
        if (typeof value === 'string') return value;
        return value instanceof Date
            ? value.toISOString()
            : new Date(value).toISOString();
    })
    createdAt: string;

    /**
     * Fecha de última actualización del evento
     */
    @Expose()
    @Transform(({ value }) => {
        if (!value) return null;
        if (typeof value === 'string') return value;
        return value instanceof Date
            ? value.toISOString()
            : new Date(value).toISOString();
    })
    updatedAt: string;

    /**
     * ID del workspace al que pertenece el evento
     */
    @Expose()
    workspaceId: string;

    /**
     * Contexto del usuario autenticado respecto a este evento: su rol y capacidades.
     * Calculado en el controller — no es un campo de la entidad.
     */
    @Expose()
    @Type(() => EventViewerResponseDto)
    viewer: EventViewerResponseDto;

    /**
     * Días de calendario restantes hasta el inicio del evento.
     * Calculado en la timezone del evento para consistencia temporal.
     * Puede ser negativo si el evento ya pasó.
     */
    @Expose()
    @Transform(({ obj }) => {
        return calculateDaysRemaining(obj.startsAt, obj.timeZone);
    })
    daysRemaining: number;
}
