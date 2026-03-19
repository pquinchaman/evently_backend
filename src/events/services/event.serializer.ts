import { Injectable } from '@nestjs/common';
import { ResourceSerializer } from '../../shared/http/serializers/resource.serializer';
import { EventEntity } from '../../domain/entities/event.entity';

/**
 * Serializer para transformar entidades EventEntity a DTOs de respuesta HTTP.
 *
 * Centraliza la lógica de serialización de eventos para todos los endpoints
 * del módulo. Extiende ResourceSerializer para reutilizar la funcionalidad
 * de serialización de objeto, colección y paginación.
 *
 * @example
 * ```typescript
 * // En el controller
 * return this.eventSerializer.serializePaginated(
 *     result,
 *     EventListItemResponseDto,
 * );
 * ```
 */
@Injectable()
export class EventSerializer extends ResourceSerializer<EventEntity> {
    // Por ahora no necesita métodos personalizados
    // En el futuro, aquí se pueden agregar transformaciones específicas
    // usando los hooks toPlain() y getTransformOptions()
}
