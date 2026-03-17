import { ICommandHandler } from '@nestjs/cqrs';
import { Repository, DeepPartial, EntityManager } from 'typeorm';
import { TransactionalCommandHandler } from './transactional-command.handler';

/**
 * Definición del comando de actualización base.
 * Los commands concretos deben extender esta estructura.
 */
export interface UpdateEntityCommandLike<TPayload> {
    payload: TPayload;
    entityManager?: EntityManager;
}

/**
 * Handler abstracto base para comandos de actualización de entidades.
 *
 * Proporciona un flujo estándar de actualización:
 * 1. Buscar la entidad existente (findEntity)
 * 2. Validar si puede ser actualizada (assertCanUpdate)
 * 3. Mapear el payload a datos de actualización (mapToEntityData)
 * 4. Aplicar los cambios a la entidad
 * 5. Persistir en la base de datos
 *
 * **Importante:**
 * - Esta clase es abstracta y NO debe tener @Injectable()
 * - Solo las clases concretas que la extienden llevan @Injectable() y @CommandHandler()
 * - Soporta transacciones mediante EntityManager opcional
 *
 * @template TEntity - Tipo de la entidad de dominio
 * @template TPayload - Tipo del payload del comando
 * @template TCommand - Tipo del comando (debe tener payload y entityManager opcional)
 *
 * @example
 * ```typescript
 * @Injectable()
 * @CommandHandler(UpdateEventCommand)
 * export class UpdateEventHandler extends UpdateEntityHandler<
 *   EventEntity,
 *   UpdateEventPayload,
 *   UpdateEventCommand
 * > {
 *   constructor(
 *     @InjectRepository(EventEntity)
 *     repository: Repository<EventEntity>,
 *   ) {
 *     super(repository);
 *   }
 *
 *   protected async findEntity(
 *     payload: UpdateEventPayload,
 *     entityManager?: EntityManager,
 *   ): Promise<EventEntity> {
 *     const repository = this.getRepository(entityManager);
 *     const event = await repository.findOne({
 *       where: { id: payload.id }
 *     });
 *     if (!event) {
 *       throw new NotFoundException('Event not found');
 *     }
 *     return event;
 *   }
 *
 *   protected async mapToEntityData(
 *     existingEntity: EventEntity,
 *     payload: UpdateEventPayload,
 *   ): Promise<DeepPartial<EventEntity>> {
 *     return {
 *       title: payload.title,
 *       description: payload.description,
 *       locationName: payload.locationName,
 *     };
 *   }
 * }
 * ```
 */
export abstract class UpdateEntityHandler<
    TEntity,
    TPayload,
    TCommand extends UpdateEntityCommandLike<TPayload>,
> extends TransactionalCommandHandler<TEntity>
{
    constructor(repository: Repository<TEntity>) {
        super(repository);
    }

    /**
     * Busca la entidad existente en la base de datos.
     *
     * Este método DEBE ser implementado por las clases hijas para definir
     * cómo localizar la entidad que se va a actualizar.
     * Debe lanzar NotFoundException si la entidad no existe.
     *
     * @param payload - Payload que contiene los criterios de búsqueda
     * @param entityManager - EntityManager opcional para consultas transaccionales
     * @returns Promise con la entidad encontrada
     * @throws NotFoundException si la entidad no se encuentra
     *
     * @example
     * ```typescript
     * protected async findEntity(
     *   payload: UpdateEventPayload,
     *   entityManager?: EntityManager,
     * ): Promise<EventEntity> {
     *   const repository = this.getRepository(entityManager);
     *   const event = await repository.findOne({
     *     where: { id: payload.id },
     *     relations: ['user']
     *   });
     *   if (!event) {
     *     throw new NotFoundException(`Event with id ${payload.id} not found`);
     *   }
     *   return event;
     * }
     * ```
     */
    protected abstract findEntity(
        payload: TPayload,
        entityManager?: EntityManager,
    ): Promise<TEntity>;

    /**
     * Valida si la entidad puede ser actualizada según las reglas de negocio.
     *
     * Este método puede ser sobrescrito por las clases hijas para definir
     * validaciones específicas. Si la validación falla, debe lanzar una
     * excepción apropiada (ForbiddenException, ValidationFailedException, etc).
     *
     * Por defecto, no realiza ninguna validación (permite la actualización).
     *
     * @param existingEntity - Entidad existente encontrada
     * @param payload - Payload que contiene los nuevos datos
     * @param entityManager - EntityManager opcional para consultas transaccionales
     * @throws Lanza excepción si la validación falla
     *
     * @example
     * ```typescript
     * protected async assertCanUpdate(
     *   existingEntity: EventEntity,
     *   payload: UpdateEventPayload,
     *   entityManager?: EntityManager,
     * ): Promise<void> {
     *   // Solo el propietario puede actualizar
     *   if (existingEntity.userId !== payload.currentUserId) {
     *     throw new ForbiddenException('You can only update your own events');
     *   }
     *   // No actualizar eventos pasados
     *   if (existingEntity.eventDate < new Date()) {
     *     throw new ValidationFailedException('Cannot update past events');
     *   }
     * }
     * ```
     */
    protected async assertCanUpdate(
        existingEntity: TEntity,
        payload: TPayload,
        entityManager?: EntityManager,
    ): Promise<void> {
        // Por defecto, sin validaciones adicionales
        // Las clases hijas pueden sobrescribir este método
    }

    /**
     * Mapea el payload del comando a los datos de actualización de la entidad.
     *
     * Este método DEBE ser implementado por las clases hijas para transformar
     * el payload de entrada en los datos específicos que se actualizarán.
     *
     * **Importante:**
     * - Solo realiza transformaciones de datos
     * - No debe hacer consultas a la base de datos
     * - Para validaciones o consultas, usar assertCanUpdate()
     * - Recibe la entidad existente por si necesita datos actuales
     *
     * @param existingEntity - Entidad existente antes de la actualización
     * @param payload - Payload que contiene los nuevos datos
     * @returns Datos mapeados para actualizar la entidad
     *
     * @example
     * ```typescript
     * protected async mapToEntityData(
     *   existingEntity: EventEntity,
     *   payload: UpdateEventPayload,
     * ): Promise<DeepPartial<EventEntity>> {
     *   return {
     *     title: payload.title ?? existingEntity.title,
     *     description: payload.description,
     *     locationName: payload.locationName,
     *     locationAddress: payload.locationAddress,
     *   };
     * }
     * ```
     */
    protected abstract mapToEntityData(
        existingEntity: TEntity,
        payload: TPayload,
    ): Promise<DeepPartial<TEntity>>;

    /**
     * Ejecuta el comando de actualización de una entidad.
     *
     * Implementa el flujo completo de actualización:
     * 1. Busca la entidad existente (findEntity)
     * 2. Valida si puede ser actualizada (assertCanUpdate)
     * 3. Mapea el payload a datos de actualización (mapToEntityData)
     * 4. Aplica los cambios a la entidad
     * 5. Persiste en la base de datos
     * 6. Retorna la entidad actualizada
     *
     * @param command - Comando que contiene el payload y opcionalmente un EntityManager
     * @returns Promise con la entidad actualizada
     *
     * @example
     * ```typescript
     * // Uso normal sin transacción
     * const event = await commandBus.execute(
     *   new UpdateEventCommand({
     *     id: 'event-123',
     *     title: 'Updated Title',
     *     description: 'New description',
     *   })
     * );
     *
     * // Uso con transacción
     * await dataSource.transaction(async (manager) => {
     *   const event = await commandBus.execute(
     *     new UpdateEventCommand(
     *       {
     *         id: 'event-123',
     *         title: 'Updated Title',
     *       },
     *       manager
     *     )
     *   );
     * });
     * ```
     */
    async execute(command: TCommand): Promise<TEntity> {
        const { payload, entityManager } = command;
        const repository = this.getRepository(entityManager);

        // 1. Buscar la entidad existente
        const existingEntity = await this.findEntity(payload, entityManager);

        // 2. Validar si puede actualizar
        await this.assertCanUpdate(existingEntity, payload, entityManager);

        // 3. Mapear payload a datos de actualización
        const updateData = await this.mapToEntityData(existingEntity, payload);

        // 4. Aplicar cambios y persistir
        Object.assign(existingEntity, updateData);
        return await repository.save(existingEntity);
    }
}
