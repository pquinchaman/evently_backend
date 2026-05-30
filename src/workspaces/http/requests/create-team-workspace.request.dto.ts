import { IsEmail, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CreateTeamWorkspaceRequestDto {
    @IsNotEmpty()
    @IsString()
    @MinLength(2)
    @MaxLength(200)
    name: string;

    @IsOptional()
    @IsEmail()
    contactEmail?: string;
}
