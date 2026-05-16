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
    ValidateIf,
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

    @ValidateIf((o) => !o.phone)
    @IsNotEmpty({ message: 'Provide at least one contact method: email or phone' })
    @IsEmail()
    @MaxLength(255)
    email?: string;

    @ValidateIf((o) => !o.email)
    @IsNotEmpty({ message: 'Provide at least one contact method: email or phone' })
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
