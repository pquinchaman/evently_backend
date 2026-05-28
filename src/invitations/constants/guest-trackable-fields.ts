import { GuestEntity } from '../../domain/entities/guest.entity';

/**
 * Campos de `GuestEntity` cuyos cambios se registran en el timeline.
 *
 * Excluidos a propósito:
 * - `isAttending`: tiene `GUEST_ATTENDANCE_CONFIRMED` como action dedicada
 *   vía `PATCH /api/guests/:id/attendance`. Incluirlo acá generaría doble logging.
 * - `isGroupContact`: tiene `GUEST_PROMOTED_TO_CONTACT` como action dedicada
 *   vía `PATCH /api/guests/:id/promote`. Mismo motivo.
 * - IDs internos y timestamps de auditoría.
 *
 * Ver [Activity Timeline Domain](../../../docs/03-domain/activity-timeline-domain.md).
 */
export const GUEST_TRACKABLE_FIELDS: ReadonlyArray<keyof GuestEntity> = [
    'fullName',
    'ageGroup',
    'email',
    'phone',
];
