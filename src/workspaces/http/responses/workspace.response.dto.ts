import { Expose, Transform, Type } from 'class-transformer';
import { WorkspaceCapabilitiesDto } from './workspace-capabilities.response.dto';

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

    @Expose()
    @Type(() => WorkspaceCapabilitiesDto)
    capabilities: WorkspaceCapabilitiesDto;
}
