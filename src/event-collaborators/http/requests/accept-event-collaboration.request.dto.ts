import { IsNotEmpty, IsString } from 'class-validator';

export class AcceptEventCollaborationRequestDto {
    @IsString()
    @IsNotEmpty()
    token: string;
}
