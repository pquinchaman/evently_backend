import { IsEmail, IsEnum, IsNotEmpty } from 'class-validator';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';

export class InviteWorkspaceMemberRequestDto {
    @IsNotEmpty()
    @IsEmail()
    email: string;

    @IsEnum(WorkspaceMemberRole)
    role: WorkspaceMemberRole;
}
