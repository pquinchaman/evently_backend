import { EventType } from '../../../domain/enums/event-type.enum';

/**
 * DTO de respuesta HTTP para la creación de un evento.
 */
export class CreateEventResponseDto {
    /**
     * ID del evento creado
     */
    id: string;

    /**
     * Título del evento
     */
    title: string;

    /**
     * Slug único del evento
     */
    slug: string;

    /**
     * Tipo de evento
     */
    eventType: EventType;

    /**
     * Fecha del evento
     */
    eventDate: Date;

    /**
     * Nombre del lugar (opcional)
     */
    locationName?: string;

    /**
     * Dirección del lugar (opcional)
     */
    locationAddress?: string;

    /**
     * Descripción del evento (opcional)
     */
    description?: string;

    /**
     * Indica si RSVP está habilitado
     */
    rsvpEnabled: boolean;

    /**
     * ID del usuario propietario del evento
     */
    userId: string;

    /**
     * Fecha de creación
     */
    createdAt: Date;
}
