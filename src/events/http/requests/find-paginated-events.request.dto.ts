import { Transform, Type } from 'class-transformer';
import {
    IsBoolean,
    IsEnum,
    IsIn,
    IsInt,
    IsOptional,
    IsString,
    Max,
    Min,
} from 'class-validator';
import { EventType } from '../../../domain/enums/event-type.enum';
import { EventStatus } from '../../../domain/enums/event-status.enum';

/**
 * DTO para los parámetros de query de la búsqueda paginada de eventos.
 *
 * Soporta paginación, ordenamiento y filtros opcionales.
 */
export class FindPaginatedEventsRequestDto {
    /**
     * Número de página (1-indexed)
     * @default 1
     */
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    page?: number = 1;

    /**
     * Cantidad de resultados por página
     * @default 10
     */
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100)
    limit?: number = 10;

    /**
     * Campo por el cual ordenar
     * Ejemplos: 'startsAt', 'title', 'createdAt'
     */
    @IsOptional()
    @IsString()
    sortBy?: string;

    /**
     * Orden de clasificación
     * @default 'DESC'
     */
    @IsOptional()
    @IsIn(['ASC', 'DESC'])
    sortOrder?: 'ASC' | 'DESC';

    /**
     * Texto de búsqueda (busca en título, descripción y ubicación)
     */
    @IsOptional()
    @IsString()
    search?: string;

    /**
     * Filtrar por tipo de evento
     */
    @IsOptional()
    @IsEnum(EventType)
    eventType?: EventType;

    /**
     * Filtrar por estado de RSVP habilitado/deshabilitado
     */
    @IsOptional()
    @Transform(({ value }) => {
        if (value === 'true') return true;
        if (value === 'false') return false;
        return value;
    })
    @IsBoolean()
    rsvpEnabled?: boolean;

    /**
     * Filtrar por estado del ciclo de vida del evento
     * Valores: draft, published, cancelled, archived
     */
    @IsOptional()
    @IsEnum(EventStatus)
    status?: EventStatus;

    /**
     * Filtrar por dimensión temporal relativa al momento actual
     * upcoming: startsAt > NOW(), past: startsAt <= NOW()
     */
    @IsOptional()
    @IsIn(['upcoming', 'past'])
    period?: 'upcoming' | 'past';
}
