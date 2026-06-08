import { IsEmail, IsOptional, IsString, MaxLength, MinLength, ValidateIf } from 'class-validator';

export class UpdateWorkspaceRequestDto {
    @IsOptional()
    @IsString()
    @MinLength(2)
    @MaxLength(200)
    name?: string;

    @IsOptional()
    @ValidateIf((o) => o.contactEmail !== null)
    @IsEmail()
    contactEmail?: string | null;
}
