import { Expose, Type } from 'class-transformer';
import { EventViewerRole } from '../../../domain/enums/event-viewer-role.enum';
import { EventCapabilitiesResponseDto } from './event-capabilities.response.dto';

export class EventViewerResponseDto {
    @Expose()
    role: EventViewerRole;

    @Expose()
    @Type(() => EventCapabilitiesResponseDto)
    capabilities: EventCapabilitiesResponseDto;
}
