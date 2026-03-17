# Convención de Arquitectura de Módulos - Evently Backend

## Principio General

Cada feature module declara sus propias dependencias de persistencia de forma explícita. No se utiliza un módulo global de dominio que exporte todos los repositorios.

## Reglas

### 1. Declaración Explícita de Entidades

Cada módulo funcional registra las entidades que necesita usando `TypeOrmModule.forFeature()`:

```typescript
@Module({
  imports: [
    CqrsModule,
    PassportModule,
    TypeOrmModule.forFeature([UserEntity, AuthSessionEntity]),
    // ... otros imports
  ],
})
export class AuthModule {}
```

**Ventajas:**
- Dependencias visibles en el módulo
- Menor acoplamiento entre módulos
- Evita que módulos accedan a repositorios innecesarios
- Más fácil de mantener y entender

### 2. Entidades Compartidas en `domain/entities`

Las entidades del modelo se mantienen en `src/domain/entities/`:

```
src/
  domain/
    entities/
      user.entity.ts
      auth-session.entity.ts
      event.entity.ts
      guest.entity.ts
      rsvp.entity.ts
    enums/
```

**Importante:** `domain/` es una carpeta técnica, no un módulo Nest. Solo contiene el modelo de negocio compartido. No tiene `domain.module.ts` ni exporta repositorios.

### 3. Extracción de Módulos de Persistencia

Solo extraer módulos compartidos cuando **dos o más feature modules** reutilicen el mismo paquete de entidades.

**Ejemplo de cuándo SÍ extraer:**

Si `AuthModule` y `UsersModule` necesitan `UserEntity` y `AuthSessionEntity`:

```typescript
// identity-persistence.module.ts
@Module({
  imports: [TypeOrmModule.forFeature([UserEntity, AuthSessionEntity])],
  exports: [TypeOrmModule],
})
export class IdentityPersistenceModule {}
```

Luego:

```typescript
@Module({
  imports: [
    CqrsModule,
    PassportModule,
    IdentityPersistenceModule,
    JwtModule.registerAsync(...),
  ],
})
export class AuthModule {}
```

**Ejemplo de cuándo NO extraer:**

Si solo un módulo usa ciertas entidades, declararlas localmente:

```typescript
@Module({
  imports: [
    CqrsModule,
    TypeOrmModule.forFeature([EventEntity, GuestEntity, RsvpEntity]),
  ],
})
export class EventsModule {}
```

### 4. Evitar Módulos Globales de Persistencia

No crear un `DomainModule` que exporte repositorios de todas las entidades. Esto crea acoplamiento innecesario y dependencias implícitas.

**Anti-patrón:**

```typescript
// ❌ NO hacer esto
@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserEntity,
      AuthSessionEntity,
      EventEntity,
      GuestEntity,
      RsvpEntity,
      // todas las entidades...
    ]),
  ],
  exports: [TypeOrmModule],
})
export class DomainModule {}
```

## Estructura de Módulos Objetivo

```
src/
  app.module.ts          # Importa solo feature modules reales
  auth/
    auth.module.ts       # Declara UserEntity, AuthSessionEntity
    commands/
    queries/
    http/
    services/
  events/
    events.module.ts     # Declara EventEntity
    commands/
    queries/
    http/
  guests/
    guests.module.ts     # Declara GuestEntity
    commands/
    queries/
    http/
  rsvps/
    rsvps.module.ts      # Declara RsvpEntity (y posiblemente EventEntity, GuestEntity)
    commands/
    queries/
    http/
  domain/                # Carpeta técnica (no módulo Nest)
    entities/            # Modelo de datos compartido
    enums/
  database/              # Carpeta técnica (no módulo Nest)
    migrations/
    seeders/
  persistence/           # Solo si hay reutilización real
    identity-persistence.module.ts
```

## Casos de Uso

### Agregar un Nuevo Módulo

1. Crear la estructura del módulo siguiendo la convención CQRS
2. Declarar las entidades necesarias con `TypeOrmModule.forFeature()`
3. No importar `DomainModule`
4. Si se repite el mismo paquete de entidades en 2+ módulos, considerar extraer un módulo de persistencia

### Compartir Repositorios

Solo cuando sea necesario:

1. Crear un módulo de persistencia específico en `src/persistence/`
2. Que el módulo exporte `TypeOrmModule`
3. Importarlo en los módulos que lo necesiten
4. El módulo debe tener un nombre que refleje su contexto (ej: `IdentityPersistenceModule`, no `DomainModule`)

## Ejemplo: AuthModule (Actual)

Nuestro `AuthModule` ya sigue esta convención:

```typescript
@Module({
  imports: [
    CqrsModule,
    PassportModule,
    TypeOrmModule.forFeature([UserEntity, AuthSessionEntity]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: configService.get<string>('JWT_EXPIRES_IN', '7d'),
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: HttpControllers,
  providers: [
    ...CommandHandlers,
    ...QueryHandlers,
    PasswordHasherService,
    TokenService,
    RefreshTokenHasherService,
    JwtStrategy,
  ],
  exports: [JwtStrategy, PassportModule],
})
export class AuthModule {}
```

**Características:**
- ✅ Declara explícitamente `UserEntity` y `AuthSessionEntity`
- ✅ No depende de un módulo global de dominio
- ✅ Dependencias visibles y locales
- ✅ Fácil de entender y mantener

## Cuándo Revisar esta Convención

- Cuando notes repetición del mismo paquete de entidades en 3+ módulos
- Cuando un bounded context claro emerja que justifique un módulo compartido
- Nunca por "anticipación" o "limpieza de código"

## Resumen

| Patrón | Cuándo Usarlo |
|--------|---------------|
| Declaración local de entidades | Por defecto, siempre |
| Módulo de persistencia compartido | Cuando 2+ módulos usen el mismo paquete |
| DomainModule global | Nunca |
