/**
 * Tipos de subject soportados por el timeline de actividad.
 *
 * El subject identifica qué entidad fue afectada por la acción.
 * El scope (event_id) siempre es un evento; el subject puede ser
 * el propio evento o cualquier entidad descendiente.
 *
 * El valor almacenado en la base de datos sigue snake_case en minúsculas
 * para mantener la convención del resto de enums del dominio.
 */
export enum EventActivitySubjectType {
    EVENT = 'event',
    INVITATION_GROUP = 'invitation_group',
    GUEST = 'guest',
    RSVP = 'rsvp',
    COLLABORATOR = 'collaborator',
}
