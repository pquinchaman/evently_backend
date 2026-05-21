import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsEnum, IsInt, IsUUID, Min, ValidateNested } from 'class-validator';
import { RsvpStatus } from '../../../domain/enums/rsvp-status.enum';

export class GuestAttendanceDto {
    @IsUUID()
    guestId: string;

    @IsBoolean()
    willAttend: boolean;
}

const SUBMITTABLE_STATUSES = [RsvpStatus.CONFIRMED, RsvpStatus.DECLINED] as const;

export class SubmitPublicRsvpRequestDto {
    @IsEnum(SUBMITTABLE_STATUSES)
    status: RsvpStatus.CONFIRMED | RsvpStatus.DECLINED;

    @IsInt()
    @Min(0)
    confirmedOpenCompanionCount: number;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => GuestAttendanceDto)
    guestAttendance: GuestAttendanceDto[];
}
