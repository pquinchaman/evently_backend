import { IsEnum } from 'class-validator';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';

export class UpdateWorkspaceMemberRoleRequestDto {
    @IsEnum(WorkspaceMemberRole)
    role: WorkspaceMemberRole;
}
