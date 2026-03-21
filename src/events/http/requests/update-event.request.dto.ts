import { IsNotEmpty, IsString, MinLength, MaxLength, IsEnum, IsDateString, IsOptional, IsBoolean } from 'class-validator';
import { EventType } from '../../../domain/enums/event-type.enum';

export class UpdateEventRequestDto {
    @IsOptional()
    @IsString()
    @MinLength(3)
    @MaxLength(200)
    title?: string;

    @IsOptional()
    @IsEnum(EventType)
    eventType?: EventType;

    @IsOptional()
    @IsDateString()
    eventDate?: string;

    @IsOptional()
    @IsString()
    @MaxLength(255)
    locationName?: string;

    @IsOptional()
    @IsString()
    locationAddress?: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsBoolean()
    rsvpEnabled?: boolean;
}
