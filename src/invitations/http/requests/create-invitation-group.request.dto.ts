import { Type } from 'class-transformer';
import {
    IsEmail,
    IsEnum,
    IsInt,
    IsNotEmpty,
    IsOptional,
    IsString,
    MaxLength,
    Min,
    ValidateNested,
} from 'class-validator';
import { GuestAgeGroup } from '../../../domain/enums/guest-age-group.enum';

export class PrimaryGuestRequestDto {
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

export class CreateInvitationGroupRequestDto {
    @IsOptional()
    @IsString()
    @MaxLength(150)
    invitationLabel?: string;

    @IsOptional()
    @IsInt()
    @Min(0)
    openCompanionCapacity?: number;

    @IsNotEmpty()
    @ValidateNested()
    @Type(() => PrimaryGuestRequestDto)
    primaryGuest: PrimaryGuestRequestDto;
}
