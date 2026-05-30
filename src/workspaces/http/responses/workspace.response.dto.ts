import { Expose, Transform } from 'class-transformer';

export class WorkspaceResponseDto {
    @Expose()
    id: string;

    @Expose()
    name: string;

    @Expose()
    type: string;

    @Expose()
    slug: string;

    @Expose()
    ownerId: string;

    @Expose()
    contactEmail: string | null;

    @Expose()
    logoUrl: string | null;

    @Expose()
    @Transform(({ value }) => (value instanceof Date ? value.toISOString() : value))
    createdAt: string;

    @Expose()
    @Transform(({ value }) => (value instanceof Date ? value.toISOString() : value))
    updatedAt: string;
}
