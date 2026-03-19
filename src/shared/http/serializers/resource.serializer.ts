import {
    ClassConstructor,
    ClassTransformOptions,
    plainToInstance,
} from 'class-transformer';
import { PaginatedResult } from '../../pagination/paginated-result.interface';

/**
 * Clase base abstracta para serializar entidades a DTOs de respuesta HTTP.
 *
 * Proporciona métodos reutilizables para transformar entidades de dominio
 * a DTOs de salida usando class-transformer con excludeExtraneousValues,
 * asegurando que solo se expongan las propiedades marcadas con @Expose().
 *
 * Soporta tres modos de serialización:
 * - Single: una entidad → un DTO
 * - Collection: array de entidades → array de DTOs
 * - Paginated: PaginatedResult<Entity> → PaginatedResult<DTO>
 *
 * Cada feature module debe crear un serializer concreto que extienda esta clase.
 *
 * @template TEntity - Tipo de la entidad de dominio a serializar
 *
 * @example
 * ```typescript
 * @Injectable()
 * export class EventSerializer extends ResourceSerializer<EventEntity> {
 *     // Opcional: agregar métodos específicos del módulo
 * }
 *
 * // En el controller
 * return this.eventSerializer.serializePaginated(
 *     result,
 *     EventListItemResponseDto,
 * );
 * ```
 */
export abstract class ResourceSerializer<TEntity> {
    /**
     * Serializa una única entidad a un DTO de respuesta.
     *
     * @param entity - Entidad de dominio a serializar
     * @param dtoClass - Clase del DTO de destino
     * @returns Instancia del DTO con solo los campos expuestos
     */
    serialize<TDto>(
        entity: TEntity,
        dtoClass: ClassConstructor<TDto>,
    ): TDto {
        return plainToInstance(
            dtoClass,
            this.toPlain(entity, dtoClass),
            this.getTransformOptions(dtoClass),
        );
    }

    /**
     * Serializa un array de entidades a un array de DTOs.
     *
     * @param entities - Array de entidades de dominio
     * @param dtoClass - Clase del DTO de destino
     * @returns Array de DTOs con solo los campos expuestos
     */
    serializeCollection<TDto>(
        entities: TEntity[],
        dtoClass: ClassConstructor<TDto>,
    ): TDto[] {
        return plainToInstance(
            dtoClass,
            entities.map((entity) => this.toPlain(entity, dtoClass)),
            this.getTransformOptions(dtoClass),
        );
    }

    /**
     * Serializa un resultado paginado, transformando solo los items
     * y preservando la metadata de paginación intacta.
     *
     * @param result - Resultado paginado con entidades
     * @param dtoClass - Clase del DTO de destino
     * @returns Resultado paginado con DTOs serializados
     */
    serializePaginated<TDto>(
        result: PaginatedResult<TEntity>,
        dtoClass: ClassConstructor<TDto>,
    ): PaginatedResult<TDto> {
        return {
            items: this.serializeCollection(result.items, dtoClass),
            pagination: result.pagination,
        };
    }

    /**
     * Hook protegido para adaptar la entidad antes de serializar.
     *
     * Permite enriquecer, transformar o remodelar datos según el DTO de destino.
     * Por defecto retorna la entidad sin modificar.
     *
     * @param entity - Entidad a adaptar
     * @param dtoClass - Clase del DTO de destino (para lógica condicional)
     * @returns Objeto plano listo para serializar
     *
     * @example
     * ```typescript
     * protected toPlain(entity: EventEntity, dtoClass: ClassConstructor<unknown>): object {
     *     if (dtoClass === EventListItemResponseDto) {
     *         return {
     *             ...entity,
     *             shortDescription: entity.description?.slice(0, 120) ?? null,
     *         };
     *     }
     *     return entity;
     * }
     * ```
     */
    protected toPlain<TDto>(
        entity: TEntity,
        dtoClass: ClassConstructor<TDto>,
    ): object {
        return entity as object;
    }

    /**
     * Hook protegido para ajustar opciones de class-transformer por DTO.
     *
     * Por defecto usa excludeExtraneousValues: true para asegurar que solo
     * se incluyan propiedades marcadas con @Expose().
     *
     * @param dtoClass - Clase del DTO de destino
     * @returns Opciones de transformación
     */
    protected getTransformOptions<TDto>(
        dtoClass: ClassConstructor<TDto>,
    ): ClassTransformOptions {
        return {
            excludeExtraneousValues: true,
        };
    }
}
