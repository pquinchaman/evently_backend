import {
    IsEmail,
    IsEnum,
    IsOptional,
    IsString,
    MaxLength,
} from 'class-validator';
import { GuestAgeGroup } from '../../../domain/enums/guest-age-group.enum';

export class UpdateGuestRequestDto {
    @IsOptional()
    @IsString()
    @MaxLength(150)
    fullName?: string;

    @IsOptional()
    @IsEnum(GuestAgeGroup)
    ageGroup?: GuestAgeGroup;

    @IsOptional()
    @IsEmail()
    @MaxLength(255)
    email?: string | null;

    @IsOptional()
    @IsString()
    @MaxLength(20)
    phone?: string | null;

}
