import { IsBoolean, IsOptional } from 'class-validator';

export class ConfirmGuestAttendanceRequestDto {
    @IsOptional()
    @IsBoolean()
    willAttend: boolean | null;
}
