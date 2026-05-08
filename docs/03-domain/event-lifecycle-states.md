# Sistema de Estados del Evento

## Propósito

Este documento describe el sistema de estados del ciclo de vida de eventos implementado en el backend de Evently.

## Estados disponibles

Los eventos en Evently pasan por un ciclo de vida controlado con cuatro estados posibles:

### 1. Draft (Borrador)

**Estado inicial por defecto**

- Se crea automáticamente cuando se crea un evento nuevo
- El evento es editable libremente mediante `PATCH /api/events/:id`
- No es visible públicamente
- Permite al organizador preparar el evento antes de publicarlo

### 2. Published (Publicado)

- El evento está publicado y visible públicamente
- La información se considera final y lista para ser compartida
- Los invitados pueden acceder al evento mediante su URL pública
- Se puede habilitar RSVP para que invitados confirmen asistencia
- Solo se puede transicionar a cancelled o archived

### 3. Cancelled (Cancelado)

- El evento fue publicado pero se canceló posteriormente
- La información sigue visible pero el evento está marcado como cancelado
- Los invitados pueden ver que el evento fue cancelado
- No se permite RSVP en eventos cancelados
- Solo se puede transicionar a archived

### 4. Archived (Archivado)

- Estado final del ciclo de vida
- Usado para eventos pasados o que ya no son relevantes
- Información preservada pero no activa
- No permite modificaciones ni transiciones adicionales

## Diagrama de transiciones

```
       +-------+
       | DRAFT |
       +-------+
           |
           | POST /events/:id/publish
           v
      +-----------+
      | PUBLISHED |
      +-----------+
           |
           | POST /events/:id/cancel
           v
      +-----------+
      | CANCELLED |
      +-----------+
           |
           | POST /events/:id/archive
           v
      +----------+
      | ARCHIVED |
      +----------+

Nota: También se puede archivar directamente desde draft o published
```

## Transiciones de estado

### Publicar evento

**Endpoint**: `POST /api/events/:id/publish`

**Condiciones**:
- El evento debe estar en estado `draft`
- Solo el propietario puede publicar el evento

**Resultado**:
- El estado cambia a `published`
- El evento se vuelve visible públicamente
- Retorna el evento actualizado con HTTP 200

**Comando**: `PublishEventCommand`
**Handler**: `PublishEventHandler`

### Cancelar evento

**Endpoint**: `POST /api/events/:id/cancel`

**Condiciones**:
- El evento debe estar en estado `published`
- Solo el propietario puede cancelar el evento

**Resultado**:
- El estado cambia a `cancelled`
- El evento sigue visible pero marcado como cancelado
- Retorna el evento actualizado con HTTP 200

**Comando**: `CancelEventCommand`
**Handler**: `CancelEventHandler`

### Archivar evento

**Endpoint**: `POST /api/events/:id/archive`

**Condiciones**:
- El evento puede estar en estado `draft`, `published`, o `cancelled`
- Solo el propietario puede archivar el evento

**Resultado**:
- El estado cambia a `archived`
- El evento se vuelve inactivo
- Retorna el evento actualizado con HTTP 200

**Comando**: `ArchiveEventCommand`
**Handler**: `ArchiveEventHandler`

## Implementación técnica

### Enum

```typescript
// src/domain/enums/event-status.enum.ts
export enum EventStatus {
    DRAFT = 'draft',
    PUBLISHED = 'published',
    CANCELLED = 'cancelled',
    ARCHIVED = 'archived',
}
```

### Entidad

```typescript
// src/domain/entities/event.entity.ts
@Column({
    name: 'status',
    type: 'enum',
    enum: EventStatus,
    default: EventStatus.DRAFT
})
status: EventStatus;
```

### Base de datos

**Migración**: `1710000000007-AddStatusToEventsTable.ts`

La columna `status` es un ENUM con valores: `draft`, `published`, `cancelled`, `archived`
El valor por defecto es `draft`

### Validaciones

Todos los handlers de transición validan:
1. **Existencia del evento**: `NotFoundException` si no se encuentra
2. **Propiedad**: `ForbiddenException` si el usuario no es el propietario
3. **Estado actual**: `BadRequestException` si la transición no es válida

### DTOs de respuesta

Los DTOs `EventDetailResponseDto` y `EventListItemResponseDto` incluyen el campo `status` para que el frontend pueda mostrar y tomar decisiones basadas en el estado del evento.

## Casos de uso

### Flujo típico: Crear y publicar evento

1. Organizador crea evento → Estado: `draft`
2. Organizador edita detalles del evento → Estado: `draft`
3. Organizador publica evento → Estado: `published`
4. Invitados acceden al evento público → Estado: `published`
5. Después del evento, organizador archiva → Estado: `archived`

### Flujo con cancelación

1. Organizador crea y publica evento → Estado: `published`
2. Por alguna razón, organizador cancela → Estado: `cancelled`
3. Invitados ven que el evento fue cancelado → Estado: `cancelled`
4. Organizador archiva el evento → Estado: `archived`

### Flujo de descarte

1. Organizador crea evento → Estado: `draft`
2. Organizador decide no continuar → Archiva directamente → Estado: `archived`

## Funcionalidad pendiente

### Restricciones de edición por estado

- **Draft**: Totalmente editable
- **Published**: Debería ser inmutable o con ediciones limitadas (TBD)
- **Cancelled**: No editable
- **Archived**: No editable

Actualmente `PATCH /api/events/:id` no valida el estado antes de permitir ediciones.

### Visibilidad pública

- Solo eventos `published` deberían ser accesibles en el endpoint público (pendiente de implementar)
- Eventos `draft` no deben ser accesibles por slug público
- Eventos `cancelled` pueden ser visibles pero con indicador de cancelación
- Eventos `archived` podrían no ser visibles o tener acceso restringido

### RSVP por estado

- RSVP solo debe permitirse en eventos `published`
- Eventos `draft`, `cancelled`, o `archived` no deben aceptar RSVP
- Esta validación se implementará en el módulo de RSVP

### Filtrado en listados

El endpoint `GET /api/events` podría beneficiarse de filtros por estado:
- Ver solo borradores
- Ver solo eventos publicados
- Ver eventos archivados
- Excluir eventos cancelados

## Referencias

- [Events Module](../04-modules/events-module.md)
- [Implementation Status](../07-status/implementation-status.md)
- [CQRS Conventions](../02-architecture/cqrs-conventions.md)
- Código fuente: `src/events/commands/{publish,cancel,archive}-event/`
