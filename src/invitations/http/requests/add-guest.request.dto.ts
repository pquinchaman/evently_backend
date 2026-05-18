import {
    IsEmail,
    IsEnum,
    IsNotEmpty,
    IsOptional,
    IsString,
    MaxLength,
} from 'class-validator';
import { GuestAgeGroup } from '../../../domain/enums/guest-age-group.enum';

export class AddGuestRequestDto {
    @IsNotEmpty()
    @IsString()
    @MaxLength(150)
    fullName: string;

    @IsOptional()
    @IsEnum(GuestAgeGroup)
    ageGroup?: GuestAgeGroup;

    @IsOptional()
    @IsEmail()
    @MaxLength(255)
    email?: string;

    @IsOptional()
    @IsString()
    @MaxLength(20)
    phone?: string;
}
