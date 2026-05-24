import { EventBus, ICommandHandler } from '@nestjs/cqrs';
import { Repository, DeepPartial, EntityManager } from 'typeorm';
import { TransactionalCommandHandler } from './transactional-command.handler';
import { CreateEventActivityDeclaration } from '../../activity/create-event-activity-declaration';
import { EntityCreatedEvent } from '../../activity/entity-created.event';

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
 * 1. Validar si la entidad puede ser creada (ensureCanCreate)
 * 2. Resolver datos derivados o calculados (resolveCreationContext)
 * 3. Mapear el payload y contexto a datos de la entidad (mapToEntityData)
 * 4. Crear la instancia de la entidad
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
 * @template TCreationContext - Tipo del contexto de creación (datos derivados)
 *
 * @example
 * ```typescript
 * interface CreateEventCreationContext {
 *   slug: string;
 * }
 *
 * @Injectable()
 * @CommandHandler(CreateEventCommand)
 * export class CreateEventHandler extends CreateEntityHandler<
 *   EventEntity,
 *   CreateEventPayload,
 *   CreateEventCommand,
 *   CreateEventCreationContext
 * > {
 *   constructor(
 *     @InjectRepository(EventEntity)
 *     repository: Repository<EventEntity>,
 *     private readonly slugService: EventSlugService,
 *   ) {
 *     super(repository);
 *   }
 *
 *   protected async ensureCanCreate(
 *     payload: CreateEventPayload,
 *     entityManager?: EntityManager,
 *   ): Promise<void> {
 *     if (payload.eventDate < new Date()) {
 *       throw new BadRequestException('Event date cannot be in the past');
 *     }
 *   }
 *
 *   protected async resolveCreationContext(
 *     payload: CreateEventPayload,
 *     entityManager?: EntityManager,
 *   ): Promise<CreateEventCreationContext> {
 *     const slug = await this.slugService.generateUniqueSlug(
 *       payload.title,
 *       entityManager,
 *     );
 *     return { slug };
 *   }
 *
 *   protected async mapToEntityData(
 *     payload: CreateEventPayload,
 *     context: CreateEventCreationContext,
 *   ): Promise<DeepPartial<EventEntity>> {
 *     return {
 *       title: payload.title,
 *       slug: context.slug,
 *       eventType: payload.eventType,
 *       eventDate: payload.eventDate,
 *       userId: payload.userId,
 *     };
 *   }
 * }
 * ```
 */
export abstract class CreateEntityHandler<
    TEntity extends object,
    TPayload,
    TCommand extends CreateEntityCommandLike<TPayload>,
    TCreationContext = Record<string, never>,
> extends TransactionalCommandHandler<TEntity>
{
    /**
     * EventBus opcional para publicar `EntityCreatedEvent` cuando el subclase
     * declara una `CreateActivityLogConfig`. Los handlers que no participan
     * del timeline pueden omitirlo.
     */
    constructor(
        repository: Repository<TEntity>,
        protected readonly eventBus?: EventBus,
    ) {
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
     * protected async ensureCanCreate(
     *   payload: CreateEventPayload,
     *   entityManager?: EntityManager,
     * ): Promise<void> {
     *   if (payload.eventDate < new Date()) {
     *     throw new BadRequestException('Event date cannot be in the past');
     *   }
     * }
     * ```
     */
    protected async ensureCanCreate(
        payload: TPayload,
        entityManager?: EntityManager,
    ): Promise<void> {
        // Por defecto, sin validaciones adicionales
        // Las clases hijas pueden sobrescribir este método
    }

    /**
     * Resuelve el contexto de creación, generando datos derivados o calculados
     * que no vienen directamente del payload pero son necesarios para crear la entidad.
     *
     * Este método puede ser sobrescrito para:
     * - Generar identificadores únicos (slugs, códigos, tokens)
     * - Calcular valores derivados que requieren consultas a base de datos
     * - Resolver referencias o metadata antes de la creación
     * - Aplicar reglas de negocio complejas que producen datos
     *
     * Por defecto, retorna un objeto vacío.
     *
     * @param payload - Payload que contiene los datos de entrada
     * @param entityManager - EntityManager opcional para consultas transaccionales
     * @returns Contexto con datos derivados necesarios para la creación
     *
     * @example
     * ```typescript
     * protected async resolveCreationContext(
     *   payload: CreateEventPayload,
     *   entityManager?: EntityManager,
     * ): Promise<{ slug: string; publicCode: string }> {
     *   const slug = await this.slugService.generateUniqueSlug(
     *     payload.title,
     *     entityManager,
     *   );
     *   const publicCode = await this.codeService.generate();
     *   return { slug, publicCode };
     * }
     * ```
     */
    protected async resolveCreationContext(
        payload: TPayload,
        entityManager?: EntityManager,
    ): Promise<TCreationContext> {
        return {} as TCreationContext;
    }

    /**
     * Mapea el payload y el contexto de creación a los datos de la entidad que se persistirán.
     *
     * Este método DEBE ser implementado por las clases hijas para transformar
     * el payload de entrada y el contexto derivado en los datos específicos de la entidad.
     *
     * **Importante:**
     * - Solo realiza transformaciones de datos
     * - No debe hacer consultas a la base de datos
     * - Los datos derivados deben calcularse en resolveCreationContext()
     * - Para validaciones, usar ensureCanCreate()
     *
     * @param payload - Payload que contiene los datos de entrada
     * @param context - Contexto con datos derivados del método resolveCreationContext
     * @returns Datos mapeados listos para crear la entidad
     *
     * @example
     * ```typescript
     * protected async mapToEntityData(
     *   payload: CreateEventPayload,
     *   context: { slug: string },
     * ): Promise<DeepPartial<EventEntity>> {
     *   return {
     *     title: payload.title,
     *     slug: context.slug,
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
        context: TCreationContext,
    ): Promise<DeepPartial<TEntity>>;

    /**
     * Hook opt-in para participar del timeline de actividad.
     *
     * Si la implementación devuelve una `CreateEventActivityDeclaration`, el
     * handler base publica un `EntityCreatedEvent` después del save. Un
     * listener separado se encarga de persistir la activity correspondiente.
     *
     * Por defecto retorna `null` — los handlers existentes no necesitan cambios.
     *
     * **Importante:** si este método retorna una declaración, el subclase
     * debe haber pasado `EventBus` a `super(...)`. De lo contrario el
     * handler base arroja un error explícito.
     *
     * @param created - Entidad recién creada y persistida.
     * @param payload - Payload del comando, por si se necesita resolver actor.
     * @param context - Contexto de creación (datos derivados resueltos antes del save).
     *                  Útil para acceder a ids relacionados como `eventId` cuando la
     *                  entidad creada no lo expone directamente.
     */
    protected declareActivity(
        _created: TEntity,
        _payload: TPayload,
        _context: TCreationContext,
    ): CreateEventActivityDeclaration | null {
        return null;
    }

    /**
     * Ejecuta el comando de creación de una nueva entidad.
     *
     * Implementa el flujo completo de creación:
     * 1. Valida si la entidad puede ser creada (ensureCanCreate)
     * 2. Resuelve datos derivados (resolveCreationContext)
     * 3. Mapea el payload y contexto a datos de la entidad (mapToEntityData)
     * 4. Crea la instancia de la entidad
     * 5. Persiste en la base de datos
     * 6. Retorna la entidad creada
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
        await this.ensureCanCreate(payload, entityManager);

        // 2. Resolver contexto de creación (datos derivados)
        const creationContext = await this.resolveCreationContext(payload, entityManager);

        // 3. Mapear payload y contexto a datos de entidad
        const entityData = await this.mapToEntityData(payload, creationContext);

        // 4. Crear y persistir la entidad
        const entity = repository.create(entityData);
        const saved = await repository.save(entity);

        // 5. Activity timeline (opt-in)
        const declaration = this.declareActivity(saved, payload, creationContext);
        if (declaration) {
            if (!this.eventBus) {
                throw new Error(
                    `${this.constructor.name}.declareActivity() retornó una declaración, ` +
                    'pero EventBus no fue provisto al constructor base. ' +
                    'Pasá EventBus a super(repository, eventBus) en el subclase.',
                );
            }
            this.eventBus.publish(
                new EntityCreatedEvent<TEntity>(saved, declaration, entityManager),
            );
        }

        return saved;
    }
}
