import { Expose } from 'class-transformer';

export class AcceptEventCollaborationResponseDto {
    @Expose()
    collaboratorId: string;

    @Expose()
    eventId: string;

    @Expose()
    userId: string;

    @Expose()
    role: string;
}
