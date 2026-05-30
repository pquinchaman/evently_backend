/**
 * Acciones registrables en el timeline de actividad de un evento.
 *
 * El valor almacenado en la base de datos sigue snake_case en minúsculas
 * para mantener la convención del resto de enums del dominio.
 *
 * Catálogo agrupado por subject:
 *
 * - Event: creación, edición y transiciones de estado del evento.
 * - InvitationGroup: creación y edición de grupos de invitación.
 * - Guest: alta, edición, promoción a contacto y confirmación de asistencia.
 * - Rsvp: confirmación pública por código de invitación.
 *
 * Nota: los eventos de colaboración (invitación, aceptación, remoción de
 * colaboradores) y de ownership (transferencia, claim) NO se registran en
 * este timeline — son gobernanza de acceso, no actividad del evento.
 * Ver ADR-008 y workspace_audit_log para el futuro registro de estos eventos.
 */
export enum EventActivityAction {
    // Event lifecycle
    EVENT_CREATED = 'event_created',
    EVENT_UPDATED = 'event_updated',
    EVENT_PUBLISHED = 'event_published',
    EVENT_CANCELLED = 'event_cancelled',
    EVENT_ARCHIVED = 'event_archived',

    // Invitation group lifecycle
    INVITATION_GROUP_CREATED = 'invitation_group_created',
    INVITATION_GROUP_UPDATED = 'invitation_group_updated',

    // Guest lifecycle
    GUEST_ADDED = 'guest_added',
    GUEST_UPDATED = 'guest_updated',
    GUEST_PROMOTED_TO_CONTACT = 'guest_promoted_to_contact',
    GUEST_ATTENDANCE_CONFIRMED = 'guest_attendance_confirmed',
    GUEST_ATTENDANCE_DECLINED = 'guest_attendance_declined',

    // RSVP público
    RSVP_SUBMITTED = 'rsvp_submitted',

    // Colaboración directa (asignación por workspace owner/admin)
    COLLABORATOR_ASSIGNED = 'collaborator_assigned',

    // Portal de cliente
    //
    // CLIENT_PORTAL_ACCESSED no se registra en el timeline del evento porque es
    // gobernanza de acceso externo, no actividad de negocio — igual que los eventos
    // de colaboración y ownership (ver nota en el encabezado de este enum).
    //
    // Implementación futura: tabla `client_portal_access_log` con columnas
    // (portal_token_id, accessed_at, ip, user_agent). Esa tabla es analítica y
    // permite saber cuántas veces y desde dónde se consultó el portal sin ensuciar
    // el timeline. El enum CLIENT_PORTAL_ACCESSED se reserva para ese registro.
    CLIENT_PORTAL_ACCESSED = 'client_portal_accessed',
}
