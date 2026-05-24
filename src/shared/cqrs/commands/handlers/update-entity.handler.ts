import { EventBus } from '@nestjs/cqrs';
import { Repository, DeepPartial, EntityManager } from 'typeorm';
import { TransactionalCommandHandler } from './transactional-command.handler';
import { UpdateEventActivityDeclaration } from '../../activity/update-event-activity-declaration';
import { EntityUpdatedEvent } from '../../activity/entity-updated.event';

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
 * 2. Validar si puede ser actualizada (ensureCanUpdate)
 * 3. Resolver datos derivados o calculados (resolveUpdateContext)
 * 4. Mapear el payload y contexto a datos de actualización (mapToEntityData)
 * 5. Aplicar los cambios a la entidad
 * 6. Persistir en la base de datos
 *
 * **Importante:**
 * - Esta clase es abstracta y NO debe tener @Injectable()
 * - Solo las clases concretas que la extienden llevan @Injectable() y @CommandHandler()
 * - Soporta transacciones mediante EntityManager opcional
 *
 * @template TEntity - Tipo de la entidad de dominio
 * @template TPayload - Tipo del payload del comando
 * @template TCommand - Tipo del comando (debe tener payload y entityManager opcional)
 * @template TUpdateContext - Tipo del contexto de actualización (datos derivados)
 *
 * @example
 * ```typescript
 * interface UpdateEventUpdateContext {
 *   shouldNotifyGuests: boolean;
 * }
 *
 * @Injectable()
 * @CommandHandler(UpdateEventCommand)
 * export class UpdateEventHandler extends UpdateEntityHandler<
 *   EventEntity,
 *   UpdateEventPayload,
 *   UpdateEventCommand,
 *   UpdateEventUpdateContext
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
 *   protected async resolveUpdateContext(
 *     existingEntity: EventEntity,
 *     payload: UpdateEventPayload,
 *     entityManager?: EntityManager,
 *   ): Promise<UpdateEventUpdateContext> {
 *     const hasDateChanged = existingEntity.eventDate !== payload.eventDate;
 *     return { shouldNotifyGuests: hasDateChanged };
 *   }
 *
 *   protected async mapToEntityData(
 *     existingEntity: EventEntity,
 *     payload: UpdateEventPayload,
 *     context: UpdateEventUpdateContext,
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
    TEntity extends object,
    TPayload,
    TCommand extends UpdateEntityCommandLike<TPayload>,
    TUpdateContext = Record<string, never>,
> extends TransactionalCommandHandler<TEntity>
{
    /**
     * EventBus opcional para publicar `EntityUpdatedEvent` cuando el subclase
     * declara una `ActivityLogConfig`. Si el subclase no participa del timeline,
     * puede omitirlo y seguir extendiendo este handler como antes.
     */
    constructor(
        repository: Repository<TEntity>,
        protected readonly eventBus?: EventBus,
    ) {
        super(repository);
    }

    /**
     * Determina si un valor opcional ha sido proporcionado y es diferente al valor actual.
     *
     * Este método es útil para detectar cambios en campos opcionales del payload.
     * Solo retorna true si el nuevo valor fue enviado (no es undefined) y es diferente
     * al valor actual de la entidad.
     *
     * @param nextValue - Nuevo valor del campo (puede ser undefined si no fue enviado)
     * @param currentValue - Valor actual de la entidad
     * @returns true si el campo fue enviado y cambió, false en caso contrario
     *
     * @example
     * ```typescript
     * const hasTitleChanged = this.hasChanged(
     *   payload.title,
     *   existingEntity.title,
     * );
     *
     * if (hasTitleChanged) {
     *   // Ejecutar lógica derivada del cambio de título
     * }
     * ```
     */
    protected hasChanged<T>(
        nextValue: T | undefined,
        currentValue: T,
    ): boolean {
        return nextValue !== undefined && nextValue !== currentValue;
    }

    /**
     * Determina si un valor Date opcional ha sido proporcionado y es diferente al valor actual.
     *
     * Este método compara fechas por su valor interno (getTime()) en lugar de por referencia,
     * lo que permite detectar correctamente si dos instancias de Date representan el mismo momento.
     *
     * @param nextValue - Nueva fecha (puede ser undefined si no fue enviada)
     * @param currentValue - Fecha actual de la entidad (puede ser undefined)
     * @returns true si la fecha fue enviada y cambió, false en caso contrario
     *
     * @example
     * ```typescript
     * const hasEventDateChanged = this.hasDateChanged(
     *   payload.eventDate,
     *   existingEntity.eventDate,
     * );
     *
     * if (hasEventDateChanged) {
     *   // Notificar a los invitados sobre el cambio de fecha
     * }
     * ```
     */
    protected hasDateChanged(
        nextValue: Date | undefined,
        currentValue: Date | undefined,
    ): boolean {
        if (nextValue === undefined) {
            return false;
        }

        if (currentValue === undefined) {
            return true;
        }

        return nextValue.getTime() !== currentValue.getTime();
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
     * protected async ensureCanUpdate(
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
    protected async ensureCanUpdate(
        existingEntity: TEntity,
        payload: TPayload,
        entityManager?: EntityManager,
    ): Promise<void> {
        // Por defecto, sin validaciones adicionales
        // Las clases hijas pueden sobrescribir este método
    }

    /**
     * Resuelve el contexto de actualización, generando datos derivados o calculados
     * que no vienen directamente del payload pero son necesarios para actualizar la entidad.
     *
     * Este método puede ser sobrescrito para:
     * - Calcular valores derivados que dependen de cambios en los datos
     * - Determinar si se deben ejecutar acciones adicionales
     * - Resolver referencias o metadata antes de la actualización
     * - Aplicar reglas de negocio complejas que producen datos
     *
     * Por defecto, retorna un objeto vacío.
     *
     * @param existingEntity - Entidad existente antes de la actualización
     * @param payload - Payload que contiene los nuevos datos
     * @param entityManager - EntityManager opcional para consultas transaccionales
     * @returns Contexto con datos derivados necesarios para la actualización
     *
     * @example
     * ```typescript
     * protected async resolveUpdateContext(
     *   existingEntity: EventEntity,
     *   payload: UpdateEventPayload,
     *   entityManager?: EntityManager,
     * ): Promise<{ shouldNotifyGuests: boolean }> {
     *   const hasDateChanged = existingEntity.eventDate.getTime() !== new Date(payload.eventDate).getTime();
     *   return { shouldNotifyGuests: hasDateChanged };
     * }
     * ```
     */
    protected async resolveUpdateContext(
        existingEntity: TEntity,
        payload: TPayload,
        entityManager?: EntityManager,
    ): Promise<TUpdateContext> {
        return {} as TUpdateContext;
    }

    /**
     * Mapea el payload y el contexto de actualización a los datos de actualización de la entidad.
     *
     * Este método DEBE ser implementado por las clases hijas para transformar
     * el payload de entrada y el contexto derivado en los datos específicos que se actualizarán.
     *
     * **Importante:**
     * - Solo realiza transformaciones de datos
     * - No debe hacer consultas a la base de datos
     * - Los datos derivados deben calcularse en resolveUpdateContext()
     * - Para validaciones, usar ensureCanUpdate()
     * - Recibe la entidad existente por si necesita datos actuales
     *
     * @param existingEntity - Entidad existente antes de la actualización
     * @param payload - Payload que contiene los nuevos datos
     * @param context - Contexto con datos derivados del método resolveUpdateContext
     * @returns Datos mapeados para actualizar la entidad
     *
     * @example
     * ```typescript
     * protected async mapToEntityData(
     *   existingEntity: EventEntity,
     *   payload: UpdateEventPayload,
     *   context: { shouldNotifyGuests: boolean },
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
        context: TUpdateContext,
    ): Promise<DeepPartial<TEntity>>;

    /**
     * Hook opt-in para participar del timeline de actividad.
     *
     * Si la implementación devuelve una `UpdateEventActivityDeclaration`, el handler
     * base publica un `EntityUpdatedEvent` después del save con el snapshot
     * pre y post mutación. Un listener separado se encarga de calcular el diff
     * y persistir la activity.
     *
     * Por defecto retorna `null` — los handlers existentes no necesitan
     * cambios para seguir funcionando.
     *
     * **Importante:** si este método retorna una declaración, el subclase
     * debe haber pasado `EventBus` a `super(...)`. De lo contrario el
     * handler base arroja un error explícito.
     *
     * @param before - Snapshot inmutable de la entidad antes del save.
     * @param after - Entidad después del save (resultado de `repository.save`).
     * @param payload - Payload del comando, por si se necesita resolver actor o subject.
     * @param context - Contexto de update (datos derivados resueltos antes del save).
     */
    protected declareActivity(
        _before: TEntity,
        _after: TEntity,
        _payload: TPayload,
        _context: TUpdateContext,
    ): UpdateEventActivityDeclaration<TEntity> | null {
        return null;
    }

    /**
     * Ejecuta el comando de actualización de una entidad.
     *
     * Implementa el flujo completo de actualización:
     * 1. Busca la entidad existente (findEntity)
     * 2. Valida si puede ser actualizada (ensureCanUpdate)
     * 3. Resuelve datos derivados (resolveUpdateContext)
     * 4. Mapea el payload y contexto a datos de actualización (mapToEntityData)
     * 5. Aplica los cambios a la entidad
     * 6. Persiste en la base de datos
     * 7. Retorna la entidad actualizada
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
        await this.ensureCanUpdate(existingEntity, payload, entityManager);

        // 3. Snapshot inmutable antes de mutar
        const before = { ...existingEntity } as TEntity;

        // 4. Resolver contexto de actualización (datos derivados)
        const updateContext = await this.resolveUpdateContext(
            existingEntity,
            payload,
            entityManager,
        );

        // 5. Mapear payload y contexto a datos de actualización
        const updateData = await this.mapToEntityData(
            existingEntity,
            payload,
            updateContext,
        );

        // 6. Aplicar cambios y persistir
        Object.assign(existingEntity, updateData);
        const saved = await repository.save(existingEntity);

        // 7. Activity timeline (opt-in)
        const declaration = this.declareActivity(before, saved, payload, updateContext);
        if (declaration) {
            if (!this.eventBus) {
                throw new Error(
                    `${this.constructor.name}.declareActivity() retornó una declaración, ` +
                    'pero EventBus no fue provisto al constructor base. ' +
                    'Pasá EventBus a super(repository, eventBus) en el subclase.',
                );
            }
            this.eventBus.publish(
                new EntityUpdatedEvent<TEntity>(before, saved, declaration, entityManager),
            );
        }

        return saved;
    }
}
