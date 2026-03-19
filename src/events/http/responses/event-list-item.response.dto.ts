import { Expose, Transform } from 'class-transformer';

/**
 * DTO de respuesta para items de evento en listados y paginación.
 *
 * Representa una vista resumida del evento, omitiendo campos pesados
 * o internos que no son necesarios en un listado.
 *
 * Solo incluye propiedades marcadas con @Expose() gracias a
 * excludeExtraneousValues en el serializador.
 *
 * MEJORES PRÁCTICAS:
 * - Usar @Expose() para incluir campos de la entidad
 * - Usar @Transform() para transformaciones simples de campos individuales
 * - Para lógica compleja que requiere múltiples propiedades, usar toPlain() en el serializer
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
    @Transform(({ value }) => value?.toISOString())
    eventDate: string; // Date → ISO string para consistencia en respuestas HTTP

    @Expose()
    locationName: string;

    @Expose()
    rsvpEnabled: boolean;
}
