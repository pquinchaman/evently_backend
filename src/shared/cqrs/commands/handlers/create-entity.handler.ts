import { ICommandHandler } from '@nestjs/cqrs';
import { Repository, DeepPartial, EntityManager } from 'typeorm';
import { TransactionalCommandHandler } from './transactional-command.handler';

/**
 * Definición del comando de creación base.
 * Los commands concretos deben extender esta estructura.
 */
export interface CreateEntityCommandLike<TPayload> {
    payload: TPayload;
    entityManager?: EntityManager;
}

/**
 * Handler abstracto base para comandos de creación de entidades.
 *
 * Proporciona un flujo estándar de creación:
 * 1. Validar si la entidad puede ser creada (assertCanCreate)
 * 2. Mapear el payload a datos de la entidad (mapToEntityData)
 * 3. Crear la instancia de la entidad
 * 4. Persistir en la base de datos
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
 * @CommandHandler(CreateEventCommand)
 * export class CreateEventHandler extends CreateEntityHandler<
 *   EventEntity,
 *   CreateEventPayload,
 *   CreateEventCommand
 * > {
 *   constructor(
 *     @InjectRepository(EventEntity)
 *     repository: Repository<EventEntity>,
 *   ) {
 *     super(repository);
 *   }
 *
 *   protected async assertCanCreate(
 *     payload: CreateEventPayload,
 *     entityManager?: EntityManager,
 *   ): Promise<void> {
 *     const repository = this.getRepository(entityManager);
 *     const existing = await repository.findOne({
 *       where: { slug: payload.slug }
 *     });
 *     if (existing) {
 *       throw new ConflictException('Slug already exists');
 *     }
 *   }
 *
 *   protected async mapToEntityData(
 *     payload: CreateEventPayload,
 *   ): Promise<DeepPartial<EventEntity>> {
 *     return {
 *       title: payload.title,
 *       slug: payload.slug,
 *       eventType: payload.eventType,
 *       eventDate: payload.eventDate,
 *       userId: payload.userId,
 *     };
 *   }
 * }
 * ```
 */
export abstract class CreateEntityHandler<
    TEntity,
    TPayload,
    TCommand extends CreateEntityCommandLike<TPayload>,
> extends TransactionalCommandHandler<TEntity>
{
    constructor(repository: Repository<TEntity>) {
        super(repository);
    }

    /**
     * Valida si la entidad puede ser creada según las reglas de negocio.
     *
     * Este método puede ser sobrescrito por las clases hijas para definir
     * validaciones específicas. Si la validación falla, debe lanzar una
     * excepción apropiada (ConflictException, ValidationFailedException, etc).
     *
     * Por defecto, no realiza ninguna validación (permite la creación).
     *
     * @param payload - Payload que contiene los datos a validar
     * @param entityManager - EntityManager opcional para consultas transaccionales
     * @throws Lanza excepción si la validación falla
     *
     * @example
     * ```typescript
     * protected async assertCanCreate(
     *   payload: CreateEventPayload,
     *   entityManager?: EntityManager,
     * ): Promise<void> {
     *   const repository = this.getRepository(entityManager);
     *   const existingEvent = await repository.findOne({
     *     where: { slug: payload.slug }
     *   });
     *   if (existingEvent) {
     *     throw new ConflictException('Event with this slug already exists');
     *   }
     * }
     * ```
     */
    protected async assertCanCreate(
        payload: TPayload,
        entityManager?: EntityManager,
    ): Promise<void> {
        // Por defecto, sin validaciones adicionales
        // Las clases hijas pueden sobrescribir este método
    }

    /**
     * Mapea el payload del comando a los datos de la entidad que se persistirán.
     *
     * Este método DEBE ser implementado por las clases hijas para transformar
     * el payload de entrada en los datos específicos de la entidad.
     *
     * **Importante:**
     * - Solo realiza transformaciones de datos
     * - No debe hacer consultas a la base de datos
     * - Para validaciones o consultas, usar assertCanCreate()
     *
     * @param payload - Payload que contiene los datos de entrada
     * @returns Datos mapeados listos para crear la entidad
     *
     * @example
     * ```typescript
     * protected async mapToEntityData(
     *   payload: CreateEventPayload,
     * ): Promise<DeepPartial<EventEntity>> {
     *   return {
     *     title: payload.title,
     *     slug: generateSlug(payload.title),
     *     eventType: payload.eventType,
     *     eventDate: new Date(payload.eventDate),
     *     userId: payload.userId,
     *     rsvpEnabled: payload.rsvpEnabled ?? true,
     *   };
     * }
     * ```
     */
    protected abstract mapToEntityData(
        payload: TPayload,
    ): Promise<DeepPartial<TEntity>>;

    /**
     * Ejecuta el comando de creación de una nueva entidad.
     *
     * Implementa el flujo completo de creación:
     * 1. Valida si la entidad puede ser creada (assertCanCreate)
     * 2. Mapea el payload a datos de la entidad (mapToEntityData)
     * 3. Crea la instancia de la entidad
     * 4. Persiste en la base de datos
     * 5. Retorna la entidad creada
     *
     * @param command - Comando que contiene el payload y opcionalmente un EntityManager
     * @returns Promise con la entidad creada
     *
     * @example
     * ```typescript
     * // Uso normal sin transacción
     * const event = await commandBus.execute(
     *   new CreateEventCommand({
     *     title: 'My Event',
     *     slug: 'my-event',
     *     eventType: EventType.WEDDING,
     *     eventDate: new Date('2026-06-15'),
     *     userId: 'user-123',
     *   })
     * );
     *
     * // Uso con transacción
     * await dataSource.transaction(async (manager) => {
     *   const event = await commandBus.execute(
     *     new CreateEventCommand(
     *       {
     *         title: 'My Event',
     *         slug: 'my-event',
     *         eventType: EventType.WEDDING,
     *         eventDate: new Date('2026-06-15'),
     *         userId: 'user-123',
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

        // 1. Validar si puede crear
        await this.assertCanCreate(payload, entityManager);

        // 2. Mapear payload a datos de entidad
        const entityData = await this.mapToEntityData(payload);

        // 3. Crear y persistir la entidad
        const entity = repository.create(entityData);
        return await repository.save(entity);
    }
}
