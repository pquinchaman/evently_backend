import { Expose, Transform } from 'class-transformer';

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
    eventType: string;

    /**
     * Fecha del evento en formato ISO 8601
     */
    @Expose()
    @Transform(({ value }) => {
        if (!value) return null;
        // Si ya es string ISO, retornarlo
        if (typeof value === 'string') return value;
        // Si es Date, convertir a ISO
        return value instanceof Date
            ? value.toISOString()
            : new Date(value).toISOString();
    })
    eventDate: string;

    /**
     * Nombre del lugar del evento
     */
    @Expose()
    locationName: string | null;

    /**
     * Dirección del lugar del evento
     */
    @Expose()
    locationAddress: string | null;

    /**
     * Descripción del evento
     */
    @Expose()
    description: string | null;

    /**
     * Indica si el RSVP está habilitado para este evento
     */
    @Expose()
    rsvpEnabled: boolean;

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
     * ID del propietario del evento
     * Útil para validaciones de permisos en el frontend
     */
    @Expose()
    ownerId: string;
}
