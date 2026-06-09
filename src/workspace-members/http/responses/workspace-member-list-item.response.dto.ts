import { Expose, Transform } from 'class-transformer';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';

export class WorkspaceMemberListItemResponseDto {
    @Expose()
    id: string;

    @Expose()
    status: 'active' | 'pending';

    @Expose()
    role: WorkspaceMemberRole;

    @Expose()
    userId: string | null;

    @Expose()
    email: string;

    @Expose()
    fullName: string | null;

    @Expose()
    invitedById: string | null;

    @Expose()
    invitedByFullName: string | null;

    @Expose()
    @Transform(({ value }) => (value instanceof Date ? value.toISOString() : value))
    createdAt: string;

    @Expose()
    eventCount: number;
}
