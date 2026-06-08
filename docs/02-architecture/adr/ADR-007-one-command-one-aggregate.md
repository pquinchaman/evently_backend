# ADR-007 — Un comando, un agregado: coordinación cross-aggregate via EventBus

**Estado:** Aceptado  
**Fecha:** 2026-05-29  
**Autores:** Equipo Evently

---

## Contexto

Al implementar `TransferEventOwnershipHandler`, el handler original usaba
`DataSource.transaction()` para modificar dos agregados en la misma operación:

1. `EventEntity.workspaceId` — cambio de dueño del evento (agregado principal)
2. `EventCollaboratorEntity` — limpieza del nuevo dueño como colaborador previo (agregado secundario)

La pregunta fue: ¿es correcto que un command handler modifique dos agregados distintos?

---

## Problema

### Violación del principio CQRS/DDD

En CQRS y DDD existe un principio fundamental:

> **Un comando modifica exactamente un agregado.**

`EventEntity` y `EventCollaboratorEntity` son agregados distintos con ciclos de vida y
responsabilidades independientes. Modificarlos juntos en una transacción dentro del mismo
handler viola la separación de responsabilidades.

### ¿Por qué es problemático?

1. **Acoplamiento implícito**: el handler de transferencia ahora conoce la existencia de
   colaboradores — dos conceptos que ADR-006 separó deliberadamente en módulos distintos.
2. **Testing más difícil**: un handler que toca dos agregados necesita fixtures de ambos.
3. **Escalabilidad**: si en el futuro hay más efectos secundarios (notificar al antiguo
   colaborador, registrar en audit log, etc.), el handler crece indefinidamente.
4. **Transaccionalidad forzada**: la limpieza del colaborador no es una precondición del
   cambio de workspace — es una consecuencia. No necesita ser atómica con la operación principal.

### Alternativa rechazada: hook `persistEntity` en el handler base

Se evaluó agregar un hook `persistEntity` al `UpdateEntityHandler` base que permitiera
envolver el `save()` en una transacción externa. Esta alternativa fue rechazada porque:

- Habilitaría el anti-patrón desde la infraestructura compartida: cualquier handler podría
  modificar múltiples agregados en una transacción simplemente sobreescribiendo el hook.
- La responsabilidad de coordinar side effects cross-aggregate pertenece al EventBus,
  no a la capa de persistencia del handler.
- La clase base existe para reducir boilerplate de un agregado, no para ser una puerta
  de entrada a operaciones multi-agregado.

---

## Decisión

**Un command handler modifica exactamente un agregado. Los efectos sobre otros agregados
se coordinan via `EventBus` + listeners.**

### Aplicado a `TransferEventOwnershipHandler`

**Antes** (anti-patrón):
```
TransferEventOwnershipHandler
  ├── em.update(EventEntity, ...) ← agregado 1
  └── em.softDelete(EventCollaboratorEntity, ...) ← agregado 2
```

**Después** (patrón correcto):
```
TransferEventOwnershipHandler (extends UpdateEntityHandler<EventEntity>)
  └── save(EventEntity) ← un solo agregado

EventBus publica OwnershipTransferredDomainEvent

Listeners reaccionan de forma independiente:
  ├── OwnershipTransferredCollaboratorCleanupListener → softDelete(EventCollaboratorEntity)
  └── OwnershipTransferredNotificationListener → sendEmail(newOwner)
```

### Qué cambia en la arquitectura

| Aspecto | Antes | Después |
|---------|-------|---------|
| Handler | `ICommandHandler` + `DataSource.transaction()` | `UpdateEntityHandler<EventEntity>` |
| Limpieza colaborador | En la misma transacción | Listener de `OwnershipTransferredDomainEvent` |
| Notificación email | Publicación directa del handler | Listener de `OwnershipTransferredDomainEvent` |
| Atomicidad | Fuerte (DB transaction) | Eventual (best-effort en listener) |

### Trade-off de atomicidad

La limpieza del colaborador pasa de ser **atómica** con el cambio de workspace a ser
**eventual** (best-effort). Este trade-off es aceptable porque:

- Si la limpieza falla, el nuevo dueño simplemente sigue apareciendo como colaborador
  además de ser el owner. No es un estado corrupto — es un dato redundante que se puede
  limpiar con una operación de reconciliación futura.
- La operación de negocio crítica (`event.workspaceId`) ya completó exitosamente.
- Si se requiriera atomicidad estricta, la solución correcta sería el patrón
  **Saga / Process Manager** — no colapsar todo en un handler.

---

## Consecuencias

**Positivas:**
- `TransferEventOwnershipHandler` es responsable de un solo agregado (`EventEntity`)
- La limpieza de colaboradores vive donde conceptualmente pertenece: como reacción
  a un evento de dominio, no como parte del comando de transferencia
- Agregar nuevos efectos secundarios al ownership transfer es tan simple como
  agregar un nuevo listener — el handler no cambia
- `UpdateEntityHandler` permanece semánticamente puro: un handler, un agregado

**Negativas / trade-offs:**
- La limpieza del colaborador deja de ser atómica con el cambio de workspace
- Si el listener falla silenciosamente (y el logger no alerta), el colaborador no se limpia
- Mayor número de clases: un listener por efecto secundario

---

## Regla general adoptada

> Si un command handler necesita modificar más de un agregado, el exceso pertenece
> a un listener que reacciona a un domain event publicado por el handler — nunca
> dentro del mismo handler ni dentro del handler base.

Esta regla aplica a todos los módulos del proyecto.

---

## Relación con otros ADRs

- ADR-004 — patrón EventBus para side effects (activity log, notificaciones): este ADR
  extiende el mismo patrón a la coordinación cross-aggregate.
- ADR-006 — separación `event-collaborators` / `event-ownership`: la razón por la que
  `EventCollaboratorEntity` no debería tocarse desde un handler de `event-ownership`.
