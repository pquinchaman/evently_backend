export interface FindInvitationGroupsQueryPayload {
    eventId: string;
    workspaceId: string;
}

/**
 * Query para listar todos los grupos de invitación de un evento.
 * 
 * Retorna información básica de cada grupo incluyendo:
 * - Datos del grupo (label, código, contacto, capacidad)
 * - Guest principal del grupo
 * - Estado actual del RSVP
 * 
 * Solo el propietario del evento puede acceder a esta información.
 */
export class FindInvitationGroupsQuery {
    constructor(public readonly payload: FindInvitationGroupsQueryPayload) {}
}
