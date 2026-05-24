import { InvitationGroupEntity } from '../../domain/entities/invitation-group.entity';

/**
 * Campos de `InvitationGroupEntity` cuyos cambios se registran en el timeline.
 *
 * Excluidos a propósito:
 * - `invitationCode`: inmutable post-creación (es la URL pública del invitado).
 * - `archivedAt`: corresponde a una transición de estado, no a un update general.
 * - IDs internos y timestamps de auditoría.
 *
 * Ver [Activity Timeline Domain](../../../docs/03-domain/activity-timeline-domain.md).
 */
export const INVITATION_GROUP_TRACKABLE_FIELDS: ReadonlyArray<keyof InvitationGroupEntity> = [
    'invitationLabel',
    'openCompanionCapacity',
];
