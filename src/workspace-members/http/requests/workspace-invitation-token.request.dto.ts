import { IsNotEmpty, IsString } from 'class-validator';

export class WorkspaceInvitationTokenRequestDto {
    @IsNotEmpty()
    @IsString()
    token: string;
}
