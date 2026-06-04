import { Expose, Transform, Type } from 'class-transformer';

class InvitationPreviewWorkspaceDto {
    @Expose()
    name: string;
}

class InvitationPreviewEventDto {
    @Expose()
    id: string;

    @Expose()
    title: string;

    @Expose()
    type: string;

    @Expose()
    @Type(() => InvitationPreviewWorkspaceDto)
    workspace: InvitationPreviewWorkspaceDto;
}

class InvitationPreviewInviterDto {
    @Expose()
    fullName: string;
}

export class InvitationPreviewResponseDto {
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
    @Type(() => InvitationPreviewEventDto)
    event: InvitationPreviewEventDto;

    @Expose()
    @Type(() => InvitationPreviewInviterDto)
    invitedBy: InvitationPreviewInviterDto;
}
