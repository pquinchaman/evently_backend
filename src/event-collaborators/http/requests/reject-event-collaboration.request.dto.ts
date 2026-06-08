import { IsNotEmpty, IsString } from 'class-validator';

export class RejectEventCollaborationRequestDto {
    @IsString()
    @IsNotEmpty()
    token: string;
}
