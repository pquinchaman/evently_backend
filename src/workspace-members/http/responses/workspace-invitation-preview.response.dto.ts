import { Expose, Transform, Type } from 'class-transformer';

class WorkspaceInvitationPreviewWorkspaceDto {
    @Expose()
    id: string;

    @Expose()
    name: string;
}

class WorkspaceInvitationPreviewInviterDto {
    @Expose()
    fullName: string;
}

export class WorkspaceInvitationPreviewResponseDto {
    @Expose()
    id: string;

    @Expose()
    role: string;

    @Expose()
    status: string;

    @Expose()
    recipientEmail: string;

    @Expose()
    @Transform(({ value }) => (value instanceof Date ? value.toISOString() : value))
    tokenExpiresAt: string | null;

    @Expose()
    @Type(() => WorkspaceInvitationPreviewWorkspaceDto)
    workspace: WorkspaceInvitationPreviewWorkspaceDto;

    @Expose()
    @Type(() => WorkspaceInvitationPreviewInviterDto)
    invitedBy: WorkspaceInvitationPreviewInviterDto;
}
