import { Expose } from 'class-transformer';

export class WorkspaceCapabilitiesDto {
    @Expose()
    canManageMembers: boolean;

    @Expose()
    canManageBilling: boolean;

    @Expose()
    canManageRoles: boolean;

    @Expose()
    canInviteGuests: boolean;

    @Expose()
    canViewConfirmations: boolean;
}
