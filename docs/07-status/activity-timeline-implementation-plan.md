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

- [x] Enum `EventActivityAction` (`src/domain/enums/event-activity-action.enum.ts`).
- [x] Enum `EventActivitySubjectType` (`src/domain/enums/event-activity-subject-type.enum.ts`).
- [x] Entidad `EventActivityEntity` con índice compuesto.
- [x] Migración TypeORM `1710000000007-CreateEventActivityTable`.
- [x] `EventActivityLogService.log(input, entityManager?)` en `src/activity/services/`.
- [x] Helper genérico `computeChanges()` + type `ChangesMap` en `src/shared/utils/changes.utils.ts` con 12 tests unitarios.
- [x] `EventActivityModule` que exporta `EventActivityLogService` y registrado en `AppModule`.

### Aceptación

- [x] `computeChanges()` ignora campos no trackeables, ignora valores iguales, normaliza Date a ISO string, trata null/undefined como equivalentes.
- [ ] Llamando `activityLog.log({...})` desde un test de integración queda una fila en la tabla. *(Pendiente correr migración + smoke test)*
- [ ] Con `EntityManager` en transacción y rollback, la fila no persiste. *(Pendiente test de integración)*

## Fase 2 — Extender los handlers base

**Objetivo:** habilitar el patrón opt-in en `CreateEntityHandler` y `UpdateEntityHandler` sin romper handlers existentes.

### Entregables

- [x] `UpdateEventActivityDeclaration<TEntity>` (`src/shared/cqrs/activity/update-event-activity-declaration.ts`).
- [x] `CreateEventActivityDeclaration` (`src/shared/cqrs/activity/create-event-activity-declaration.ts`).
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
- [x] `EVENT_TRACKABLE_FIELDS` en `src/events/constants/event-trackable-fields.ts`.
- [x] `UpdateEventHandler` override de `declareActivity`, recibe `EventBus`.
- [x] `UpdateEventCommandPayload` extendido con `actorLabel`.
- [x] `UpdateEventController` populando `actorLabel` desde `user.fullName`.
- [x] `EventActivityModule` registra listeners.
- [x] `EventsModule` importa `EventActivityModule`.
- [ ] Test de integración real `PATCH /events/:id` → fila en `event_activity`. *(Pendiente — requiere DB de test setup)*

### Aceptación

- [x] Tests unitarios verifican: diff con cambios → escribe; sin cambios → no escribe; sólo no-trackeables → no escribe; EntityManager se propaga; errores del logger se capturan sin propagarse.
- [ ] Verificación end-to-end contra DB real. *(Próxima sesión)*

### Hallazgo importante de la implementación

**NestJS `EventBus.publish()` no espera handlers async.** La atomicidad estricta que pensábamos lograr pasando `EntityManager` no se cumple: si el listener arroja después de que el publisher retornó, el comando ya commiteó. Ver [ADR-004](../02-architecture/adr/ADR-004-activity-timeline.md#sobre-la-atomicidad-clarificación-post-implementación) actualizado. Aceptable para B2C de bajo volumen; los listeners hacen `try/catch` + `Logger.error()` para auditoría.

## Fase 4 — Creaciones

**Objetivo:** habilitar `EVENT_CREATED`, `GUEST_ADDED`, `INVITATION_GROUP_CREATED`.

### Entregables

- [x] `CreateEventHandler` con `declareActivity` + snapshot, recibe `EventBus`.
- [x] `AddGuestHandler` con `declareActivity` + snapshot. Define `AddGuestCreationContext { eventId }` para anclar el timeline al evento padre.
- [x] `CreateInvitationGroupHandler` (composite, no usa `CreateEntityHandler`) inyecta `EventBus` y publica `EntityCreatedEvent` manualmente después de la TX.
- [x] `actorLabel` en los 3 commands + populado en los 3 controllers desde `user.fullName`.
- [x] `InvitationsModule` importa `EventActivityModule` (EventsModule ya lo importaba en Fase 3).
- [ ] Tests de integración real (`POST /api/events`, `POST /api/invitation-groups/:groupId/guests`, `POST /api/events/:id/invitation-groups`). *(Pendiente — requiere DB de test)*

### Cambio de API: `declareActivity` ahora recibe `context`

Para resolver el caso de `AddGuestHandler` (el `eventId` no está en `created` ni en `payload` — vive en el grupo padre, derivable durante `resolveCreationContext`), se extendió la firma del hook en ambos handlers base:

```ts
// CreateEntityHandler
protected declareActivity(
    created: TEntity,
    payload: TPayload,
    context: TCreationContext,  // ⬅ NUEVO
): CreateEventActivityDeclaration | null

// UpdateEntityHandler — simetría
protected declareActivity(
    before: TEntity,
    after: TEntity,
    payload: TPayload,
    context: TUpdateContext,    // ⬅ NUEVO
): UpdateEventActivityDeclaration<TEntity> | null
```

El contexto se calcula en `resolveCreationContext`/`resolveUpdateContext`, así que el dato derivado fluye al hook sin queries extra ni acoplamiento.

### Aceptación

- [x] Los 3 handlers concretos compilan y siguen pasando tests.
- [x] Type-check limpio en todo el proyecto.
- [x] `UpdateEventHandler.declareActivity` actualizado al nuevo signature (sin cambios funcionales).
- [ ] Verificación end-to-end contra DB real. *(Próxima sesión)*

## Fase 5 — Updates de guest e invitation group

**Objetivo:** completar el set de updates.

### Entregables

- [x] `GUEST_TRACKABLE_FIELDS` (`src/invitations/constants/guest-trackable-fields.ts`) — `fullName, ageGroup, email, phone`.
- [x] `INVITATION_GROUP_TRACKABLE_FIELDS` — `invitationLabel, openCompanionCapacity`.
- [x] `UpdateGuestHandler` con `declareActivity` + `UpdateGuestUpdateContext { eventId }` resuelto desde el guest cargado con relations.
- [x] `UpdateInvitationGroupHandler` con `declareActivity`. `eventId` se toma directo de `before.event.id` (ya cargado en `findEntity`).
- [x] `actorLabel` en ambos commands + populado en ambos controllers desde `user.fullName`.
- [x] Doc de dominio corregida: Guest trackable usa `fullName` (no `firstName/lastName` — la entidad real tiene un solo campo).
- [ ] Tests de integración real. *(Pendiente — requiere DB de test)*

### Aceptación

- [x] Type-check limpio (`tsc --noEmit`).
- [x] Tests existentes (32) siguen pasando.
- [x] Ambos handlers compilan, declaran sus activities, y reciben `EventBus` por constructor.

## Fase 6 — Transiciones de estado y casos ad-hoc

**Objetivo:** cubrir handlers que no extienden los base, o lo hacen con semántica de transición.

### Hallazgo de implementación

Los 4 handlers que **sí extienden `UpdateEntityHandler`** (Publish/Cancel/Archive/ConfirmGuestAttendance) reusan el hook `declareActivity` con un `trackableFields` de un solo campo (`['status']` o `['willAttend']`). Esto deja que el listener calcule el diff automáticamente y la action enum aporta la semántica. Cero duplicación.

Los 2 handlers **custom** (PromoteGuestToContact, SubmitPublicRsvp) inyectan `EventActivityLogService` directamente y llaman `log()` post-operación. PromoteGuestToContact lo hace dentro de su `DataSource.transaction` → atomicidad real. SubmitPublicRsvp lo hace post-save → best-effort (no usa TX global).

### Entregables

- [x] `PublishEventHandler` registra `EVENT_PUBLISHED` con `trackableFields: ['status']`.
- [x] `CancelEventHandler` registra `EVENT_CANCELLED` igual.
- [x] `ArchiveEventHandler` registra `EVENT_ARCHIVED` igual.
- [x] `ConfirmGuestAttendanceHandler` registra `GUEST_ATTENDANCE_CONFIRMED` con `trackableFields: ['willAttend']` + `eventId` resuelto en context.
- [x] `PromoteGuestToContactHandler` registra `GUEST_PROMOTED_TO_CONTACT` con direct call dentro de la TX.
- [x] `SubmitPublicRsvpHandler` registra `RSVP_SUBMITTED` con `actor_user_id = null` y `actor_label` derivado del guest contacto.
- [x] `PublicModule` importa `EventActivityModule`.
- [x] `actorLabel` agregado a los 6 commands + populado en los 6 controllers.

### Decisión cerrada

No fue necesario un `StateTransitionHandler` abstracto: el hook `declareActivity` con `trackableFields` específico cubre las 4 transiciones que extienden `UpdateEntityHandler` con cero boilerplate. Los 2 custom merecen ser custom por su lógica compuesta o pública.

## Fase 7 — Endpoint de lectura

**Objetivo:** exponer el timeline al frontend.

### Entregables

- [x] `timeline-cursor.util.ts` — encode/decode opaco base64url + 7 tests.
- [x] `GetEventTimelineQuery` + payload con `cursor` y `limit` opcionales.
- [x] `GetEventTimelineHandler` con paginación por cursor (`(created_at, id) <`), clamp 1-100 (default 20), validación de ownership.
- [x] `GetEventTimelineResult` con `items: TimelineActivityItem[]` + `nextCursor: string | null`.
- [x] `GetEventTimelineRequestDto` con validación class-validator.
- [x] `GetEventTimelineController` exponiendo `GET /events/:eventId/timeline`.
- [x] Registrados en `EventActivityModule`.
- [x] 10 tests del handler (NotFound, Forbidden, shape, cursor flow, clamping, cursor inválido, ordering).

### Aceptación

- [x] Sólo el `ownerId` del evento puede leer el timeline (NotFound/Forbidden).
- [x] Cursor opaco — el cliente lo reenvía tal cual sin parsearlo.
- [x] Paginación estable bajo inserts concurrentes (orden `(created_at DESC, id DESC)` + filtro lexicográfico).
- [x] `nextCursor: null` cuando no hay más páginas.
- [x] Cursor inválido se trata como primera página (no arroja error).
- [x] Type-check limpio.
- [ ] Test e2e contra DB real. *(Pendiente — requiere DB de test)*

## Fase 8 — Observabilidad y métricas

**Objetivo:** poder responder "¿cuántos logs se están perdiendo?" en producción.

### Entregables

- [x] Structured logging en `EntityUpdatedActivityHandler`: emite `activity_log_written` (debug) y `activity_log_failed` (error) como JSON parsable.
- [x] Structured logging en `EntityCreatedActivityHandler`: idem.
- [x] Structured logging en `SubmitPublicRsvpHandler.logActivity`: idem (con `invitationGroupId` adicional).
- [x] Cada log incluye `eventId`, `action`, `subjectType`, `subjectId`, `actorUserId`, `error` (en failures).
- [ ] Métricas contadoras por action — pendiente de infra (no hay client de Prometheus/Datadog en el proyecto).

### Formato de logs

Cada listener emite uno de dos eventos:

```json
// Caso éxito — DEBUG level
{"event":"activity_log_written","eventId":"...","action":"event_updated","subjectType":"event","subjectId":"...","changedFields":["title","capacity"]}

// Caso fallo — ERROR level + stack trace separado
{"event":"activity_log_failed","eventId":"...","action":"event_updated","subjectType":"event","subjectId":"...","actorUserId":"...","error":"connection refused"}
```

### Aceptación

- [x] Los 3 puntos donde puede perderse una activity (2 listeners + RSVP público) emiten logs estructurados parseables.
- [x] El campo `event` permite filtrar fácilmente en cualquier log aggregator (ej. `event:activity_log_failed`).
- [x] El stack trace va separado del mensaje JSON para no romper el parsing.
- [x] Type-check limpio, 49/49 tests pasan.

### Integration point para métricas (futuro)

Cuando se incorpore un cliente de métricas (ej. `@nestjs/terminus` + Prometheus exporter), el lugar exacto donde inyectar contadores son las dos branches `try/catch` de cada listener:

```ts
// En el try, después del log de éxito:
this.metrics.counter('activity_log_written', { action: declaration.action }).inc();

// En el catch:
this.metrics.counter('activity_log_failed', { action: declaration.action }).inc();
```

Alertas naturales:
- `rate(activity_log_failed[5m]) > 0` → page on first failure
- `rate(activity_log_failed[1h]) / rate(activity_log_written[1h]) > 0.01` → degraded mode

Hasta que exista esa infra, los logs estructurados sirven como fuente de métricas vía log aggregation (Datadog Logs, CloudWatch Insights, Loki).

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
