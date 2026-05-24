import { EventEntity } from '../../domain/entities/event.entity';

/**
 * Campos de `EventEntity` cuyos cambios se registran en el timeline.
 *
 * Excluidos a propósito:
 * - `slug`: derivado del título; el título mismo se loguea.
 * - `status`: tiene actions dedicadas de transición (`EVENT_PUBLISHED`, `EVENT_CANCELLED`, `EVENT_ARCHIVED`).
 * - `updatedById`, `updatedAt`, `createdAt`, `createdById`, `ownerId`: auditoría técnica, no contenido del evento.
 *
 * Ver [Activity Timeline Domain](../../../docs/03-domain/activity-timeline-domain.md)
 * para el catálogo completo y reglas de trackeo.
 */
export const EVENT_TRACKABLE_FIELDS: ReadonlyArray<keyof EventEntity> = [
    'title',
    'eventType',
    'startsAt',
    'endsAt',
    'timeZone',
    'locationName',
    'locationAddress',
    'description',
    'rsvpEnabled',
];
