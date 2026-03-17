# Shared CQRS Infrastructure

Esta carpeta contiene las clases abstractas base y utilidades compartidas para implementar patrones CQRS en los feature modules de Evently.

## 📋 Contenido

```
shared/cqrs/
├── commands/
│   └── handlers/
│       ├── transactional-command.handler.ts
│       ├── create-entity.handler.ts
│       └── update-entity.handler.ts
├── queries/
│   └── handlers/
│       ├── transactional-query.handler.ts
│       ├── find-one-entity.handler.ts
│       ├── find-many-entity.handler.ts
│       └── find-paginated-entity.handler.ts
├── exceptions/
│   └── validation-failed.exception.ts
└── index.ts
```

## 🎯 Propósito

Proporcionar clases base reutilizables para operaciones CRUD estándar con CQRS, reduciendo código repetitivo mientras se mantiene flexibilidad para lógica de negocio específica.

## ✨ Características

- ✅ Soporte transaccional completo con EntityManager
- ✅ Validaciones de negocio mediante hooks extensibles
- ✅ Ordenamiento flexible y filtros personalizables
- ✅ Soporte para relaciones y soft-delete
- ✅ Excepciones tipadas para mejor manejo de errores

**Nota**: El contrato `PaginatedResult<T>` vive en `shared/pagination` (no es exclusivo de CQRS), pero se re-exporta desde este módulo por conveniencia.

## 🚀 Uso

### 1. Command: Crear Entidad

**Paso 1:** Define el payload y el command

```typescript
// src/events/commands/create-event/create-event.payload.ts
export interface CreateEventPayload {
    userId: string;
    title: string;
    slug: string;
    eventType: EventType;
    eventDate: Date;
    locationName?: string;
    description?: string;
}

// src/events/commands/create-event/create-event.command.ts
import { CreateEntityCommandLike } from '@shared/cqrs';

export class CreateEventCommand implements CreateEntityCommandLike<CreateEventPayload> {
    constructor(
        public readonly payload: CreateEventPayload,
        public readonly entityManager?: EntityManager,
    ) {}
}
```

**Paso 2:** Implementa el handler concreto

```typescript
// src/events/commands/create-event/create-event.handler.ts
import { Injectable, ConflictException } from '@nestjs/common';
import { CommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial, EntityManager } from 'typeorm';
import { CreateEntityHandler } from '@shared/cqrs';
import { EventEntity } from '@domain/entities/event.entity';
import { CreateEventCommand } from './create-event.command';
import { CreateEventPayload } from './create-event.payload';

@Injectable()
@CommandHandler(CreateEventCommand)
export class CreateEventHandler extends CreateEntityHandler<
    EventEntity,
    CreateEventPayload,
    CreateEventCommand
> {
    constructor(
        @InjectRepository(EventEntity)
        repository: Repository<EventEntity>,
    ) {
        super(repository);
    }

    protected async assertCanCreate(
        payload: CreateEventPayload,
        entityManager?: EntityManager,
    ): Promise<void> {
        const repository = this.getRepository(entityManager);
        const existing = await repository.findOne({
            where: { slug: payload.slug },
        });
        if (existing) {
            throw new ConflictException('Event with this slug already exists');
        }
    }

    protected async mapToEntityData(
        payload: CreateEventPayload,
    ): Promise<DeepPartial<EventEntity>> {
        return {
            userId: payload.userId,
            title: payload.title,
            slug: payload.slug,
            eventType: payload.eventType,
            eventDate: payload.eventDate,
            locationName: payload.locationName,
            description: payload.description,
            rsvpEnabled: true,
        };
    }
}
```

**Paso 3:** Usa el command en un controller

```typescript
// src/events/http/controllers/create-event.controller.ts
@Post()
async create(@Body() dto: CreateEventDto, @CurrentUser() user: AuthenticatedUser) {
    const event = await this.commandBus.execute(
        new CreateEventCommand({
            userId: user.id,
            title: dto.title,
            slug: dto.slug,
            eventType: dto.eventType,
            eventDate: new Date(dto.eventDate),
            locationName: dto.locationName,
            description: dto.description,
        })
    );
    return event;
}
```

### 2. Command: Actualizar Entidad

```typescript
// Handler
@Injectable()
@CommandHandler(UpdateEventCommand)
export class UpdateEventHandler extends UpdateEntityHandler<
    EventEntity,
    UpdateEventPayload,
    UpdateEventCommand
> {
    constructor(
        @InjectRepository(EventEntity)
        repository: Repository<EventEntity>,
    ) {
        super(repository);
    }

    protected async findEntity(
        payload: UpdateEventPayload,
        entityManager?: EntityManager,
    ): Promise<EventEntity> {
        const repository = this.getRepository(entityManager);
        const event = await repository.findOne({
            where: { id: payload.id },
        });
        if (!event) {
            throw new NotFoundException('Event not found');
        }
        return event;
    }

    protected async assertCanUpdate(
        existingEntity: EventEntity,
        payload: UpdateEventPayload,
        entityManager?: EntityManager,
    ): Promise<void> {
        // Validar permisos, estado, etc.
        if (existingEntity.userId !== payload.currentUserId) {
            throw new ForbiddenException('You can only update your own events');
        }
    }

    protected async mapToEntityData(
        existingEntity: EventEntity,
        payload: UpdateEventPayload,
    ): Promise<DeepPartial<EventEntity>> {
        return {
            title: payload.title,
            description: payload.description,
            locationName: payload.locationName,
            locationAddress: payload.locationAddress,
        };
    }
}
```

### 3. Query: Buscar Una Entidad

```typescript
// Query
export class FindOneEventQuery implements FindOneEntityQueryLike<EventEntity> {
    constructor(
        public readonly where: any,
        public readonly relations?: FindOptionsRelations<EventEntity>,
        public readonly withDeleted?: boolean,
        public readonly entityManager?: EntityManager,
    ) {}
}

// Handler
@Injectable()
@QueryHandler(FindOneEventQuery)
export class FindOneEventHandler extends FindOneEntityHandler<
    EventEntity,
    FindOneEventQuery
> {
    constructor(
        @InjectRepository(EventEntity)
        repository: Repository<EventEntity>,
    ) {
        super(repository);
    }

    protected buildDefaultRelations(): FindOptionsRelations<EventEntity> {
        return { user: true };
    }
}

// Uso
const event = await queryBus.execute(
    new FindOneEventQuery({ id: 'event-123' })
);
```

### 4. Query: Buscar Múltiples Entidades

```typescript
// Query
export class FindManyEventsQuery implements FindManyEntityQueryLike<EventEntity> {
    constructor(
        public readonly where: any,
        public readonly relations?: FindOptionsRelations<EventEntity>,
        public readonly order?: FindOptionsOrder<EventEntity>,
        public readonly take?: number,
        public readonly withDeleted?: boolean,
        public readonly entityManager?: EntityManager,
    ) {}
}

// Handler
@Injectable()
@QueryHandler(FindManyEventsQuery)
export class FindManyEventsHandler extends FindManyEntityHandler<
    EventEntity,
    FindManyEventsQuery
> {
    constructor(
        @InjectRepository(EventEntity)
        repository: Repository<EventEntity>,
    ) {
        super(repository);
    }

    protected buildDefaultRelations(): FindOptionsRelations<EventEntity> {
        return { user: true };
    }

    protected buildDefaultOrder(): FindOptionsOrder<EventEntity> {
        return { eventDate: 'DESC' };
    }
}

// Uso
const events = await queryBus.execute(
    new FindManyEventsQuery(
        { userId: 'user-123' },
        undefined, // relations (usa defaults)
        undefined, // order (usa defaults)
        10 // take
    )
);
```

### 5. Query: Búsqueda Paginada

```typescript
// Filtros específicos
export interface EventFilters {
    userId?: string;
    eventType?: EventType;
    rsvpEnabled?: boolean;
    search?: string;
}

// Query
export class FindPaginatedEventsQuery implements FindPaginatedEntityQueryLike {
    constructor(
        public readonly page?: number,
        public readonly limit?: number,
        public readonly sortBy?: string,
        public readonly sortOrder?: 'ASC' | 'DESC',
        public readonly filters?: EventFilters,
    ) {}
}

// Handler
@Injectable()
@QueryHandler(FindPaginatedEventsQuery)
export class FindPaginatedEventsHandler extends FindPaginatedEntityHandler<
    EventEntity,
    EventFilters,
    FindPaginatedEventsQuery
> {
    constructor(
        @InjectRepository(EventEntity)
        repository: Repository<EventEntity>,
    ) {
        super(repository, 'event'); // 'event' es el alias para el query builder
    }

    protected async applyCustomFilters(
        qb: SelectQueryBuilder<EventEntity>,
        filters?: EventFilters,
    ): Promise<void> {
        if (filters?.userId) {
            qb.andWhere('event.userId = :userId', { userId: filters.userId });
        }
        if (filters?.eventType) {
            qb.andWhere('event.eventType = :eventType', {
                eventType: filters.eventType,
            });
        }
        if (filters?.rsvpEnabled !== undefined) {
            qb.andWhere('event.rsvpEnabled = :rsvpEnabled', {
                rsvpEnabled: filters.rsvpEnabled,
            });
        }
        if (filters?.search) {
            qb.andWhere(
                '(event.title LIKE :search OR event.description LIKE :search)',
                { search: `%${filters.search}%` },
            );
        }
    }

    protected applyDefaultSorting(qb: SelectQueryBuilder<EventEntity>): void {
        qb.orderBy('event.eventDate', 'DESC').addOrderBy('event.createdAt', 'DESC');
    }
}

// Uso
const result = await queryBus.execute(
    new FindPaginatedEventsQuery(
        1, // page
        10, // limit
        'eventDate', // sortBy
        'ASC', // sortOrder
        { userId: 'user-123', rsvpEnabled: true } // filters
    )
);

console.log(result.items); // Array de eventos
console.log(result.pagination.totalItems); // Total de items
console.log(result.pagination.totalPages); // Total de páginas
```

## 📝 Reglas de Uso

### ✅ Hacer

- Crear commands y queries específicos por caso de uso o entidad
- Extender las clases base abstractas proporcionadas
- Sobrescribir hooks de validación cuando sea necesario
- Usar `assertCan*` methods para lanzar excepciones claras
- Documentar payloads y filtros personalizados
- Registrar handlers concretos con `@Injectable()` y `@CommandHandler()` / `@QueryHandler()`

### ❌ No Hacer

- No usar las clases base directamente en el módulo
- No registrar múltiples handlers para la misma clase de command/query
- No hacer consultas de base de datos en `mapToEntityData()`
- No retornar boolean en hooks de validación (lanzar excepciones en su lugar)
- No añadir `@Injectable()` a las clases abstractas base
- No mezclar lógica de negocio con transformaciones de datos

## 🔄 Soporte Transaccional

Todos los handlers soportan transacciones mediante EntityManager opcional:

```typescript
// Con transacción
await dataSource.transaction(async (manager) => {
    const event = await commandBus.execute(
        new CreateEventCommand(
            {
                userId: 'user-123',
                title: 'My Event',
                slug: 'my-event',
                eventType: EventType.WEDDING,
                eventDate: new Date('2026-06-15'),
            },
            manager // EntityManager de la transacción
        )
    );
    
    // Otras operaciones dentro de la misma transacción...
});
```

## 🎨 Mejoras Implementadas

Esta implementación incluye las siguientes mejoras sobre el template original:

1. **Validaciones consistentes:** Uso de `assertCan*` en lugar de `can*` con boolean
2. **Soporte transaccional unificado:** Base compartida `TransactionalCommandHandler` y `TransactionalQueryHandler`
3. **Paginación corregida:** Aplicación real de filtros y relaciones
4. **Separación clara:** Commands/Queries concretos por feature, no clases genéricas compartidas en el bus
5. **Excepciones tipadas:** `ValidationFailedException` en lugar de `Error` genérico
6. **Documentación extensa:** Cada clase incluye ejemplos de uso

## 📚 Referencias

- [NestJS CQRS Documentation](https://docs.nestjs.com/recipes/cqrs)
- [TypeORM Documentation](https://typeorm.io/)
- [Convenciones CQRS Evently](../../auth/README.md)

---

**Última actualización:** 17 de marzo de 2026
