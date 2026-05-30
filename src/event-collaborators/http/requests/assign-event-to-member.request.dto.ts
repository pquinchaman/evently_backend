import { IsNotEmpty, IsUUID } from 'class-validator';

export class AssignEventToMemberRequestDto {
    @IsUUID()
    @IsNotEmpty()
    memberId: string;
}
