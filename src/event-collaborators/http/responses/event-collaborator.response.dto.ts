import { Expose, Transform, Type } from 'class-transformer';

class CollaboratorUserDto {
    @Expose()
    id: string;

    @Expose()
    fullName: string;

    @Expose()
    email: string;
}

export class EventCollaboratorResponseDto {
    @Expose()
    id: string;

    @Expose()
    eventId: string;

    @Expose()
    userId: string;

    @Expose()
    role: string;

    @Expose()
    @Type(() => CollaboratorUserDto)
    user: CollaboratorUserDto;

    @Expose()
    @Transform(({ value }) => (value instanceof Date ? value.toISOString() : value))
    createdAt: string;
}
