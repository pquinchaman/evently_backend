import {
    IsInt,
    IsOptional,
    IsString,
    MaxLength,
    Min,
} from 'class-validator';

export class UpdateInvitationGroupRequestDto {
    @IsOptional()
    @IsString()
    @MaxLength(150)
    label?: string | null;

    @IsOptional()
    @IsInt()
    @Min(0)
    companionLimit?: number;
}
