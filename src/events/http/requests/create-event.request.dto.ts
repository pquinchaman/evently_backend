import { IsNotEmpty, IsString, MinLength, MaxLength, IsEnum, IsDateString, IsOptional, IsBoolean } from 'class-validator';
import { EventType } from '../../../domain/enums/event-type.enum';

export class CreateEventRequestDto {
    @IsNotEmpty()
    @IsString()
    @MinLength(3)
    @MaxLength(200)
    title: string;

    @IsNotEmpty()
    @IsEnum(EventType)
    eventType: EventType;

    @IsNotEmpty()
    @IsDateString()
    eventDate: string;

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
