import { Expose, Transform } from 'class-transformer';
import { toIsoTimestamp } from '../../../shared/utils/date.utils';

/**
 * DTO de respuesta para grupo de invitación.
 *
 * Representa la vista del grupo de invitación después de su creación o consulta.
 * Solo incluye propiedades marcadas con @Expose() gracias a excludeExtraneousValues
 * en el serializador.
 */
export class InvitationGroupResponseDto {
    @Expose()
    id: string;

    @Expose()
    eventId: string;

    @Expose()
    invitationCode: string;

    @Expose()
    invitationLabel: string | null;

    @Expose()
    openCompanionCapacity: number;

    @Expose()
    @Transform(toIsoTimestamp)
    createdAt: string;

    @Expose()
    @Transform(toIsoTimestamp)
    updatedAt: string;

    @Expose()
    @Transform(toIsoTimestamp)
    archivedAt: string | null;
}
