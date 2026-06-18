import { Expose, Transform } from 'class-transformer';
import { calculateDaysRemaining } from '../../../shared/utils/scheduling.utils';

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
    type: string;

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

    @Expose()
    @Transform(({ value }) => {
        if (!value) return null;
        if (typeof value === 'string') return value;
        if (value instanceof Date) return value.toISOString();
        return value;
    })
    createdAt: string; // Date → ISO 8601 timestamp para precisión temporal

    @Expose()
    venueName: string;

    @Expose()
    canRsvp: boolean;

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

    @Expose()
    totalGuests: number;

    @Expose()
    confirmedCount: number;
}
