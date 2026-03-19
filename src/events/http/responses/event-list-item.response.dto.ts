import { Expose } from 'class-transformer';

/**
 * DTO de respuesta para items de evento en listados y paginación.
 *
 * Representa una vista resumida del evento, omitiendo campos pesados
 * o internos que no son necesarios en un listado.
 *
 * Solo incluye propiedades marcadas con @Expose() gracias a
 * excludeExtraneousValues en el serializador.
 */
export class EventListItemResponseDto {
    @Expose()
    id: string;

    @Expose()
    title: string;

    @Expose()
    slug: string;

    @Expose()
    eventType: string;

    @Expose()
    eventDate: Date;

    @Expose()
    locationName: string;

    @Expose()
    rsvpEnabled: boolean;
}
