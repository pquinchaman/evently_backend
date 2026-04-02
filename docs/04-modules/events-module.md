# Events Module

Este documento es la fuente canónica del módulo de eventos.

## Propósito

El módulo `events` concentra los casos de uso del agregado Event disponibles en el backend.

## Alcance actual

### Endpoints implementados

- `POST /api/events`
- `GET /api/events`
- `PATCH /api/events/:id`

### Estado funcional

- creación de eventos
- actualización de eventos
- listado paginado de eventos por usuario autenticado

## Estructura del módulo

```text
src/events/
├── commands/
├── queries/
├── http/
│   ├── controllers/
│   ├── requests/
│   └── responses/
├── services/
├── events.module.ts
└── index.ts
```

## Reglas de negocio activas

1. El acceso es autenticado mediante JWT.
2. El slug del evento debe ser único.
3. La creación y actualización se resuelven mediante commands.
4. El listado se resuelve mediante query paginada.

## Convenciones aplicadas

- Request DTO y Response DTO por caso de uso.
- Declaración local de `EventEntity` en el módulo.
- Uso de CQRS con handlers específicos.
- Serialización paginada en el borde HTTP.

## Backlog inmediato del módulo

- `GET /api/events/:id`
- `DELETE /api/events/:id`
- `GET /api/events/:id/dashboard`

## Referencias

- [Estado de implementación](../07-status/implementation-status.md)
- [CQRS Conventions](../02-architecture/cqrs-conventions.md)
- [Arquitectura de módulos](../02-architecture/module-architecture.md)
