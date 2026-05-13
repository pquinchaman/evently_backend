# Changelog

Todos los cambios notables del proyecto se documentarán en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/),
y este proyecto adhiere a [Versionado Semántico](https://semver.org/lang/es/).

## [2.1.0] - 2026-05-13

Release minor con nueva funcionalidad de cálculo temporal en DTOs de respuesta.

### Agregado

- Función `calculateDaysRemaining()` en `src/shared/utils/scheduling.utils.ts`
  - Calcula días de calendario restantes hasta el inicio del evento
  - Usa la timezone del evento como referencia única para ambas fechas
  - Normaliza fechas a inicio de día para cálculo consistente
  - Puede retornar valores negativos si el evento ya pasó
  - Parámetro opcional `now` para facilitar testing

- Campo `daysRemaining: number` en DTOs de respuesta de eventos
  - Agregado a `EventListItemResponseDto`
  - Agregado a `EventDetailResponseDto`
  - Cálculo automático vía decorador `@Transform`
  - Siempre presente en respuestas (no nullable)

### Cambiado

- Imports de `date-fns` en `scheduling.utils.ts` ahora incluyen:
  - `startOfDay`: Para normalizar fechas a inicio de día
  - `differenceInDays`: Para calcular diferencia en días de calendario

### Mejorado

- **Consistencia temporal**: Eliminación de discrepancias cuando cliente y evento están en zonas horarias diferentes
- **Centralización**: Lógica de cálculo temporal ahora vive exclusivamente en backend
- **Precisión**: Cálculo de días siempre usa la misma referencia temporal (timezone del evento)
- **Separación de responsabilidades**: Frontend consume valores temporales sin lógica de negocio

### Técnico

- La función `calculateDaysRemaining` usa `toZonedTime` para convertir tanto `startsAt` como `now` a la timezone del evento antes de calcular
- El cálculo considera días de calendario, no tiempo real transcurrido
- Compatible con eventos pasados, presentes y futuros
- No requiere cambios en entidades ni migraciones (campo derivado, no persistido)

## [2.0.0] - 2026-05-13

Release mayor por cambio incompatible en el contrato de scheduling del módulo de eventos.

### Agregado

- Scheduling de eventos con fecha, hora y zona horaria IANA en los endpoints `POST /api/events` y `PATCH /api/events/:id`
- Persistencia de `starts_at`, `ends_at` y `time_zone` en la entidad de eventos
- Resolver `EventSchedulePayloadResolver` para centralizar validación, normalización y composición del payload de scheduling
- Utilidades timezone-aware basadas en `date-fns` y `date-fns-tz` para conversión UTC/local
- Usuario organizador de desarrollo en el seeder local del backend

### Cambiado

- El contrato de eventos deja de usar el enfoque date-only y ahora normaliza scheduling a UTC conservando la timezone IANA del evento
- Los DTOs de respuesta de eventos exponen `startsAt`, `endsAt` y `timeZone` como representación canónica temporal
- La migración base de eventos consolida columnas de scheduling y `status` desde la creación de la tabla
- Documentación operativa y del módulo de eventos actualizada para reflejar reglas de scheduling, timezone y seeders

### Removido

- Uso del campo legado `event_date` en la creación y actualización de eventos
- Conversión manual de scheduling apoyada en `Intl` dentro del flujo principal del backend

## [1.5.0] - 2026-05-08

### Agregado

- Sistema de estados del ciclo de vida de eventos con cuatro estados: `draft`, `published`, `cancelled`, `archived`
- Campo `status` en la entidad `EventEntity` con valor por defecto `draft`
- Enum `EventStatus` para representar los estados del evento
- Migración `1710000000007-AddStatusToEventsTable` para agregar columna status
- Comando `PublishEventCommand` para publicar eventos (transición draft → published)
- Comando `CancelEventCommand` para cancelar eventos (transición published → cancelled)
- Comando `ArchiveEventCommand` para archivar eventos (transición draft/published/cancelled → archived)
- Handler `PublishEventHandler` con validaciones de estado y propiedad
- Handler `CancelEventHandler` con validaciones de estado y propiedad
- Handler `ArchiveEventHandler` con validaciones de estado y propiedad
- Endpoint `POST /api/events/:id/publish` para publicar eventos
- Endpoint `POST /api/events/:id/cancel` para cancelar eventos
- Endpoint `POST /api/events/:id/archive` para archivar eventos
- Campo `status` en DTOs `EventDetailResponseDto` y `EventListItemResponseDto`
- Documento `docs/03-domain/event-lifecycle-states.md` con descripción completa del sistema de estados

### Cambiado

- Los eventos ahora se crean por defecto en estado `draft` en lugar de no tener estado
- Actualizado `docs/04-modules/events-module.md` con nuevos endpoints y reglas de negocio
- Actualizado `docs/07-status/implementation-status.md` con funcionalidad pendiente

### Mejorado

- Control granular sobre el ciclo de vida de eventos con transiciones validadas
- Mayor seguridad mediante validación de propiedad en transiciones de estado
- Mejor separación de responsabilidades entre edición (PATCH) y transiciones de estado (POST)

## [1.4.0] - 2026-05-06

### Agregado

- Soporte para respuestas HTTP 204 No Content mediante decorador `@NoContentSuccess()`
- Patrón Strategy para gestionar diferentes modos de respuesta HTTP exitosa
- Interfaz `SuccessResponsePolicy` para declarar políticas de respuesta
- Interfaz `SuccessResponseStrategy` para implementar estrategias de respuesta
- Estrategia `EnvelopeSuccessStrategy` para respuestas con envelope (modo por defecto)
- Estrategia `NoContentSuccessStrategy` para respuestas 204 sin body
- Validaciones automáticas de configuración HTTP (modo vs status code)
- ADR-002 documentando la decisión arquitectónica del patrón Strategy
- Endpoint `GET /api/events/:id` para obtener detalle de un evento

### Cambiado

- `PATCH /api/events/:id` ahora responde 204 No Content en lugar de 200 OK con envelope
- `HttpResponseInterceptor` refactorizado para usar patrón Strategy en lugar de lógica monolítica
- `@SuccessMessage` ahora aplica explícitamente la política "envelope"
- Documentación HTTP actualizada con las dos políticas de respuesta soportadas

### Mejorado

- Separación de responsabilidades en el interceptor HTTP (coordinador vs estrategias)
- Semántica HTTP más correcta para comandos sin representación
- Extensibilidad para agregar nuevos modos de respuesta en el futuro

## [1.3.0] - 2026-05-05

### Agregado

- Módulo de eventos con CQRS
- Comando `CreateEventCommand` para crear eventos
- Comando `UpdateEventCommand` para actualizar eventos
- Query `FindPaginatedEventsQuery` para listar eventos paginados
- Endpoint `POST /api/events` para crear eventos
- Endpoint `GET /api/events` para listar eventos con paginación
- Endpoint `PATCH /api/events/:id` para actualizar eventos

## [1.2.0] - 2026-05-04

### Agregado

- Convención HTTP uniforme con interceptor global
- Decorador `@SuccessMessage` para mensajes de éxito personalizados
- Exception filter global para normalización de errores
- Utilidades para formateo de errores de validación
- Documentación de contrato HTTP en `docs/05-api/`

## [1.1.0] - 2026-05-03

### Agregado

- Módulo de autenticación con JWT
- Refresh tokens con rotación
- Comando `RegisterUserCommand`
- Comando `LoginCommand`
- Comando `RefreshTokenCommand`
- Query `GetCurrentUserQuery`
- Guards de autenticación: `JwtAuthGuard`
- Strategy `JwtStrategy` para validación de tokens

## [1.0.0] - 2026-05-02

### Agregado

- Configuración inicial del proyecto con NestJS
- Estructura de módulos y convenciones CQRS
- Configuración de TypeORM con migraciones
- Seeders para datos de desarrollo
- Documentación inicial del proyecto
- Entidades de dominio: User, Event, Guest, InvitationGroup, Rsvp
