import { Expose } from 'class-transformer';

export class EventCapabilitiesResponseDto {
    @Expose()
    canEdit: boolean;

    @Expose()
    canInviteCollaborator: boolean;

    @Expose()
    canDelete: boolean;
}
