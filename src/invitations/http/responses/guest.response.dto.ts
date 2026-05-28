import { Expose, Transform } from 'class-transformer';
import { toIsoTimestamp } from '../../../shared/utils/date.utils';
import { GuestAgeGroup } from '../../../domain/enums/guest-age-group.enum';

export class GuestResponseDto {
    @Expose()
    id: string;

    @Expose()
    invitationGroupId: string;

    @Expose()
    fullName: string;

    @Expose()
    ageGroup: GuestAgeGroup;

    @Expose()
    isGroupContact: boolean;

    @Expose()
    email: string | null;

    @Expose()
    phone: string | null;

    @Expose()
    isAttending: boolean | null;

    @Expose()
    @Transform(toIsoTimestamp)
    createdAt: string;

    @Expose()
    @Transform(toIsoTimestamp)
    updatedAt: string;
}
