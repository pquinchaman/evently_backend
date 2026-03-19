import { Injectable } from '@nestjs/common';
import { ClassConstructor, plainToInstance } from 'class-transformer';
import { PaginatedResult } from '../../pagination/paginated-result.interface';

/**
 * Servicio compartido para serializar entidades a DTOs de respuesta HTTP.
 *
 * Proporciona métodos reutilizables para transformar entidades de dominio
 * a DTOs de salida usando class-transformer con excludeExtraneousValues,
 * asegurando que solo se expongan las propiedades marcadas con @Expose().
 *
 * FILOSOFÍA DE DISEÑO:
 * Este servicio es un wrapper simple sobre class-transformer. TODA la lógica
 * de transformación debe vivir en los DTOs usando:
 * - @Expose() para whitelist de campos
 * - @Transform() para transformaciones de campos individuales
 * - @Type() para conversión de tipos anidados
 *
 * NO crear serializers personalizados por módulo. Este servicio es suficiente
 * para todos los casos de uso si los DTOs están bien diseñados.
 *
 * Soporta tres modos de serialización:
 * - Single: una entidad → un DTO
 * - Collection: array de entidades → array de DTOs
 * - Paginated: PaginatedResult<Entity> → PaginatedResult<DTO>
 *
 * @example
 * ```typescript
 * // En el controller
 * constructor(private readonly serializer: ResourceSerializer) {}
 *
 * async handle() {
 *     const result = await this.queryBus.execute(query);
 *     return this.serializer.serializePaginated(
 *         result,
 *         EventListItemResponseDto,
 *     );
 * }
 * ```
 *
 * @example
 * ```typescript
 * // En el DTO: toda la transformación vive aquí
 * export class EventListItemResponseDto {
 *     @Expose()
 *     id: string;
 *
 *     @Expose()
 *     @Transform(({ value }) => value?.toISOString())
 *     eventDate: string;
 *
 *     @Expose()
 *     @Transform(({ obj }) => `${obj.locationName} - ${obj.locationAddress}`.trim())
 *     fullLocation: string;
 * }
 * ```
 */
@Injectable()
export class ResourceSerializer {
    /**
     * Serializa una única entidad a un DTO de respuesta.
     *
     * @param entity - Entidad de dominio a serializar (cualquier tipo)
     * @param dtoClass - Clase del DTO de destino que define con @Expose qué exponer
     * @returns Instancia del DTO con solo los campos expuestos, o null si entity es null/undefined
     *
     * @example
     * ```typescript
     * const dto = this.serializer.serialize(eventEntity, EventDetailResponseDto);
     * ```
     */
    serialize<TEntity, TDto>(
        entity: TEntity | null | undefined,
        dtoClass: ClassConstructor<TDto>,
    ): TDto | null {
        if (entity == null) {
            return null;
        }

        return plainToInstance(dtoClass, entity, {
            excludeExtraneousValues: true,
            enableImplicitConversion: false,
        });
    }

    /**
     * Serializa un array de entidades a un array de DTOs.
     *
     * @param entities - Array de entidades de dominio
     * @param dtoClass - Clase del DTO de destino que define con @Expose qué exponer
     * @returns Array de DTOs con solo los campos expuestos
     *
     * @example
     * ```typescript
     * const dtos = this.serializer.serializeCollection(events, EventListItemResponseDto);
     * ```
     */
    serializeCollection<TEntity, TDto>(
        entities: TEntity[] | null | undefined,
        dtoClass: ClassConstructor<TDto>,
    ): TDto[] {
        if (entities == null) {
            return [];
        }

        return plainToInstance(dtoClass, entities, {
            excludeExtraneousValues: true,
            enableImplicitConversion: false,
        });
    }

    /**
     * Serializa un resultado paginado, transformando solo los items
     * y preservando la metadata de paginación intacta.
     *
     * @param result - Resultado paginado con entidades
     * @param dtoClass - Clase del DTO de destino que define con @Expose qué exponer
     * @returns Resultado paginado con DTOs serializados
     *
     * @example
     * ```typescript
     * const paginated = this.serializer.serializePaginated(
     *     result,
     *     EventListItemResponseDto,
     * );
     * ```
     */
    serializePaginated<TEntity, TDto>(
        result: PaginatedResult<TEntity>,
        dtoClass: ClassConstructor<TDto>,
    ): PaginatedResult<TDto> {
        return {
            items: this.serializeCollection(result.items, dtoClass),
            pagination: result.pagination,
        };
    }
}
