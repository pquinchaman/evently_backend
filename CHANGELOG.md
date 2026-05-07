# Changelog

Todos los cambios notables del proyecto se documentarán en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/),
y este proyecto adhiere a [Versionado Semántico](https://semver.org/lang/es/).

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
