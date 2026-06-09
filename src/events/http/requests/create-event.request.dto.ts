import { IsNotEmpty, IsString, MinLength, MaxLength, IsEnum, IsDateString, IsOptional, IsBoolean, Matches } from 'class-validator';
import { Transform } from 'class-transformer';
import { EventType } from '../../../domain/enums/event-type.enum';

export class CreateEventRequestDto {
    @IsNotEmpty()
    @IsString()
    @MinLength(3)
    @MaxLength(200)
    title: string;

    @IsNotEmpty()
    @IsEnum(EventType)
    type: EventType;

    @IsNotEmpty()
    @IsDateString()
    startDate: string;

    @IsNotEmpty()
    @IsString()
    @Matches(/^([01]\d|2[0-3]):([0-5]\d)$/, {
        message: 'startTime must be in HH:mm format (24-hour)',
    })
    startTime: string;

    @IsNotEmpty()
    @IsString()
    @MinLength(1)
    @MaxLength(100)
    timeZone: string;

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
    venueName?: string;

    @IsOptional()
    @IsString()
    venueAddress?: string;

    @IsOptional()
    @IsString()
    description?: string;

    @Transform(({ value }) => value ?? true)
    @IsBoolean()
    canRsvp: boolean;
}
