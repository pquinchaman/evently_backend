import { IsNotEmpty, IsUUID } from 'class-validator';

export class MoveEventToWorkspaceRequestDto {
    @IsNotEmpty()
    @IsUUID()
    targetWorkspaceId: string;
}
