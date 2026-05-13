import { IsNotEmpty, IsString, MinLength, MaxLength, IsEnum, IsDateString, IsOptional, IsBoolean, Matches } from 'class-validator';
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
    startDate?: string;

    @IsOptional()
    @IsString()
    @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, {
        message: 'startTime must be in HH:mm format (24-hour)',
    })
    startTime?: string;

    @IsOptional()
    @IsString()
    @MinLength(1)
    @MaxLength(100)
    timeZone?: string;

    @IsOptional()
    @IsBoolean()
    hasEndSchedule?: boolean;

    @IsOptional()
    @IsDateString()
    endDate?: string;

    @IsOptional()
    @IsString()
    @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, {
        message: 'endTime must be in HH:mm format (24-hour)',
    })
    endTime?: string;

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
