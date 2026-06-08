import { Expose, Transform } from 'class-transformer';

export class CollaboratorInvitationResponseDto {
    @Expose()
    id: string;

    @Expose()
    eventId: string;

    @Expose()
    recipientEmail: string;

    @Expose()
    role: string;

    @Expose()
    status: string;

    @Expose()
    @Transform(({ value }) => (value instanceof Date ? value.toISOString() : value))
    tokenExpiresAt: string | null;

    @Expose()
    @Transform(({ value }) => (value instanceof Date ? value.toISOString() : value))
    createdAt: string;
}
