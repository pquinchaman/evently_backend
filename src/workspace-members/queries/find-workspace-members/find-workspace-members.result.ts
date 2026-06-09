import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';

export interface WorkspaceMemberListItem {
    id: string;
    status: 'active' | 'pending';
    role: WorkspaceMemberRole;
    userId: string | null;
    email: string;
    fullName: string | null;
    invitedById: string | null;
    invitedByFullName: string | null;
    createdAt: Date;
    eventCount: number;
}
