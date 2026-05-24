import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

/**
 * Query params del endpoint `GET /events/:eventId/timeline`.
 *
 * - `cursor`: string opaco devuelto en la respuesta anterior. Si no se envía
 *   o se envía vacío/inválido, se retorna la primera página.
 * - `limit`: tamaño de página. Default 20, máximo 100.
 */
export class GetEventTimelineRequestDto {
    @IsOptional()
    @IsString()
    cursor?: string;

    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100)
    limit?: number;
}
