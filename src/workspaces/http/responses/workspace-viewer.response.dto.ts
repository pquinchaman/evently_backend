import { Expose, Type } from 'class-transformer';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';
import { WorkspaceCapabilitiesDto } from './workspace-capabilities.response.dto';

export class WorkspaceViewerResponseDto {
    @Expose()
    role: WorkspaceMemberRole | null;

    @Expose()
    @Type(() => WorkspaceCapabilitiesDto)
    capabilities: WorkspaceCapabilitiesDto;
}
