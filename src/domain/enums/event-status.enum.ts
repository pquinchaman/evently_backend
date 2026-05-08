/**
 * Estados del ciclo de vida de un evento.
 *
 * - DRAFT: Borrador inicial, editable, no visible públicamente
 * - PUBLISHED: Publicado y visible, información final
 * - CANCELLED: Evento cancelado, información visible pero marcado como cancelado
 * - ARCHIVED: Archivado después del evento o cancelación, solo lectura
 */
export enum EventStatus {
    DRAFT = 'draft',
    PUBLISHED = 'published',
    CANCELLED = 'cancelled',
    ARCHIVED = 'archived',
}
