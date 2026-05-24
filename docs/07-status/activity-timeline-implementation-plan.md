# Plan de implementación — Activity Timeline

Este documento secuencia la implementación del feature en fases incrementales. Cada fase entrega valor independiente y puede mergearse por separado.

## Estado

- ADR-004: propuesto, pendiente de aprobación final.
- Implementación: no iniciada.

## Principios del plan

1. **Iteraciones cortas y mergeables**: cada fase deja el sistema funcional.
2. **Empezar por la infraestructura compartida**, después aplicar a casos concretos.
3. **No tocar handlers concretos hasta tener la base validada**.
4. **Tests por fase**: cada fase incluye sus pruebas; no se acumulan al final.

## Fase 0 — Confirmar decisiones pendientes

Todas las decisiones quedaron cerradas y reflejadas en [Activity Timeline Domain](../03-domain/activity-timeline-domain.md) y [Activity Timeline Module](../04-modules/activity-timeline-module.md):

- [x] Nombre de la entidad: `event_activity`.
- [x] Política de retención: **forever** (revisar cuando la tabla supere 5M filas).
- [x] Granularidad de updates: **una activity multi-campo** por request.
- [x] `actor_label`: **payload explícito** en cada command.
- [x] Traducción de `action` a copy: **frontend**.
- [x] Trackable Guest: `firstName, lastName, ageGroup, email, phone`.
- [x] Trackable InvitationGroup: `invitationLabel, openCompanionCapacity`.
- [x] Transiciones de estado: ad-hoc (no `StateTransitionHandler` abstracto).

## Fase 1 — Infraestructura de persistencia

**Objetivo:** poder escribir activities a mano vía un servicio.

### Entregables

- [x] Enum `ActivityAction` (`src/domain/enums/activity-action.enum.ts`).
- [x] Enum `ActivitySubjectType` (`src/domain/enums/activity-subject-type.enum.ts`).
- [x] Entidad `EventActivityEntity` con índice compuesto.
- [x] Migración TypeORM `1710000000007-CreateEventActivityTable`.
- [x] `ActivityLogService.log(input, entityManager?)` en `src/activity/services/`.
- [x] Helper genérico `computeChanges()` + type `ChangesMap` en `src/shared/utils/changes.utils.ts` con 12 tests unitarios.
- [x] `ActivityModule` que exporta `ActivityLogService` y registrado en `AppModule`.

### Aceptación

- [x] `computeChanges()` ignora campos no trackeables, ignora valores iguales, normaliza Date a ISO string, trata null/undefined como equivalentes.
- [ ] Llamando `activityLog.log({...})` desde un test de integración queda una fila en la tabla. *(Pendiente correr migración + smoke test)*
- [ ] Con `EntityManager` en transacción y rollback, la fila no persiste. *(Pendiente test de integración)*

## Fase 2 — Extender los handlers base

**Objetivo:** habilitar el patrón opt-in en `CreateEntityHandler` y `UpdateEntityHandler` sin romper handlers existentes.

### Entregables

- [x] `UpdateActivityDeclaration<TEntity>` (`src/shared/cqrs/activity/update-activity-declaration.ts`).
- [x] `CreateActivityDeclaration` (`src/shared/cqrs/activity/create-activity-declaration.ts`).
- [x] `EntityCreatedEvent<TEntity>` y `EntityUpdatedEvent<TEntity>` (`src/shared/cqrs/activity/`).
- [x] `UpdateEntityHandler` recibe `EventBus` opcional, snapshot inmutable, publica evento si `declareActivity()` retorna declaración.
- [x] `CreateEntityHandler` análogo.
- [x] Tests unitarios del base: 11 tests entre los dos (sin hook, con hook, snapshot inmutable, propagación de EntityManager, error explícito sin EventBus).
- [x] Exports actualizados en `shared/cqrs/index.ts`.
- [x] `ChangesMap` reemplazado por `FieldChange` + `EntityChanges` en `src/shared/utils/changes.utils.ts`.

### Aceptación

- [x] Los handlers concretos existentes siguen compilando sin cambios (eventBus opcional).
- [x] Test verifica que sin override del hook no se publica nada.
- [x] Test verifica que con override se publica el evento con before/after/config correctos.
- [x] Test verifica que el snapshot `before` es inmutable después del save.
- [x] Test verifica que se arroja error explícito si el hook retorna config pero falta EventBus.

### Riesgo cumplido

Los handlers concretos que quieran loguear necesitarán recibir `EventBus` en su constructor y pasarlo a `super(...)`. Cambio mecánico, atraviesa varios archivos. Se aborda en Fase 3+.

## Fase 3 — Listeners y primer caso end-to-end

**Objetivo:** tener `EVENT_UPDATED` funcionando completo.

### Entregables

- [x] `EntityUpdatedActivityHandler` listener + 5 tests (`src/activity/listeners/`).
- [x] `EntityCreatedActivityHandler` listener + 4 tests.
- [x] `EVENT_TRACKABLE_FIELDS` en `src/events/services/event-trackable-fields.ts`.
- [x] `UpdateEventHandler` override de `declareActivity`, recibe `EventBus`.
- [x] `UpdateEventCommandPayload` extendido con `actorLabel`.
- [x] `UpdateEventController` populando `actorLabel` desde `user.fullName`.
- [x] `ActivityModule` registra listeners.
- [x] `EventsModule` importa `ActivityModule`.
- [ ] Test de integración real `PATCH /events/:id` → fila en `event_activity`. *(Pendiente — requiere DB de test setup)*

### Aceptación

- [x] Tests unitarios verifican: diff con cambios → escribe; sin cambios → no escribe; sólo no-trackeables → no escribe; EntityManager se propaga; errores del logger se capturan sin propagarse.
- [ ] Verificación end-to-end contra DB real. *(Próxima sesión)*

### Hallazgo importante de la implementación

**NestJS `EventBus.publish()` no espera handlers async.** La atomicidad estricta que pensábamos lograr pasando `EntityManager` no se cumple: si el listener arroja después de que el publisher retornó, el comando ya commiteó. Ver [ADR-004](../02-architecture/adr/ADR-004-activity-timeline.md#sobre-la-atomicidad-clarificación-post-implementación) actualizado. Aceptable para B2C de bajo volumen; los listeners hacen `try/catch` + `Logger.error()` para auditoría.

## Fase 4 — Creaciones

**Objetivo:** habilitar `EVENT_CREATED`, `GUEST_ADDED`, `INVITATION_GROUP_CREATED`.

### Entregables

- [ ] `CreateEventHandler` con `buildActivityLogConfig` + snapshot.
- [ ] `AddGuestHandler` análogo.
- [ ] `CreateInvitationGroupHandler` análogo.
- [ ] Tests de integración correspondientes.

## Fase 5 — Updates de guest e invitation group

**Objetivo:** completar el set de updates.

### Entregables

- [ ] `GUEST_TRACKABLE_FIELDS` e `INVITATION_GROUP_TRACKABLE_FIELDS`.
- [ ] `UpdateGuestHandler` con `buildActivityLogConfig`.
- [ ] `UpdateInvitationGroupHandler` análogo.
- [ ] Tests.

## Fase 6 — Transiciones de estado y casos ad-hoc

**Objetivo:** cubrir handlers que no extienden los base.

Cada uno inyecta `EventBus` directamente y publica el evento correspondiente, o llama a `ActivityLogService.log()` si la simplicidad lo justifica.

### Entregables

- [ ] `PublishEventHandler` registra `EVENT_PUBLISHED`.
- [ ] `CancelEventHandler` registra `EVENT_CANCELLED`.
- [ ] `ArchiveEventHandler` registra `EVENT_ARCHIVED`.
- [ ] `ConfirmGuestAttendanceHandler` registra `GUEST_ATTENDANCE_CONFIRMED`.
- [ ] `PromoteGuestToContactHandler` registra `GUEST_PROMOTED_TO_CONTACT`.
- [ ] `SubmitPublicRsvpHandler` registra `RSVP_SUBMITTED` con `actor_user_id = null`.

### Decisión pendiente

Si la duplicación entre estos handlers se vuelve dolorosa (≥ 3 que repiten el mismo boilerplate), evaluar un `StateTransitionHandler` abstracto. Por ahora, mantener ad-hoc.

## Fase 7 — Endpoint de lectura

**Objetivo:** exponer el timeline al frontend.

### Entregables

- [ ] Query `GetEventTimelineQuery` + handler con paginación por cursor.
- [ ] Endpoint `GET /api/events/:id/timeline?cursor&limit`.
- [ ] Result type + serializer HTTP.
- [ ] Validación de propiedad: sólo el `ownerId` del evento puede ver el timeline.
- [ ] Tests del endpoint.

## Fase 8 — Observabilidad y métricas

**Objetivo:** poder responder "¿cuántos logs se están perdiendo?" en producción.

### Entregables

- [ ] Logger estructurado en los listeners para fallos.
- [ ] Métrica/contador de activities escritas por acción (opcional, según infra disponible).

## Resumen visual

| Fase | Esfuerzo | Valor visible al usuario | Dependencias |
|---|---|---|---|
| 0 — Decisiones | bajo | no | — |
| 1 — Infra persistencia | medio | no | 0 |
| 2 — Hooks en base handlers | medio | no | 1 |
| 3 — Primer caso (`EVENT_UPDATED`) | medio | sí, mínimo | 2 |
| 4 — Creaciones | bajo | sí | 2 |
| 5 — Updates de guest/group | bajo | sí | 2 |
| 6 — Transiciones ad-hoc | medio | sí | 1 |
| 7 — Endpoint lectura | medio | sí, completo | 1 |
| 8 — Observabilidad | bajo | no | 3+ |

## Criterio de "feature listo"

- Todas las acciones del catálogo se loguean correctamente.
- El endpoint de lectura responde con paginación funcional.
- Los tests cubren tanto el camino feliz como el rollback ante fallo del listener.
- La documentación de dominio refleja decisiones finales (no hay "decisión pendiente" abiertas).

## Referencias

- [ADR-004: Activity Timeline](../02-architecture/adr/ADR-004-activity-timeline.md)
- [Activity Timeline Domain](../03-domain/activity-timeline-domain.md)
- [Activity Timeline Module](../04-modules/activity-timeline-module.md)
