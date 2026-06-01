export interface FindInvitationGroupsQueryPayload {
    eventId: string;
    workspaceId: string;
    userId: string;
}

/**
 * Query para listar todos los grupos de invitación de un evento.
 *
 * Retorna información básica de cada grupo incluyendo:
 * - Datos del grupo (label, código, contacto, capacidad)
 * - Guest principal del grupo
 * - Estado actual del RSVP
 *
 * Accesible por el propietario del evento o sus colaboradores.
 */
export class FindInvitationGroupsQuery {
    constructor(public readonly payload: FindInvitationGroupsQueryPayload) {}
}
