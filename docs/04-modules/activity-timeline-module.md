# Activity Timeline Module

Este documento describe la arquitectura técnica del feature de timeline de actividad.

## Propósito

Servir como referencia para implementadores y reviewers: dónde vive cada pieza, cómo se integran, qué se inyecta dónde.

## Alcance

- Entidad de persistencia `event_activity`.
- Servicios y helpers para escribir activities.
- Hooks de los handlers base (`CreateEntityHandler`, `UpdateEntityHandler`).
- Listeners de los eventos de dominio (`EntityCreatedEvent`, `EntityUpdatedEvent`).
- Endpoint de lectura `GET /events/:id/timeline`.

Queda fuera del alcance:

- Notificaciones push o emails derivados (otros listeners independientes los pueden consumir más adelante).
- UI del timeline (vive en el frontend).

## Arquitectura

```text
┌──────────────────────────────────────────────────────────────┐
│ Handler concreto (UpdateEventHandler, AddGuestHandler, ...)   │
│   - lógica de negocio                                         │
│   - declara declareActivity() (12 líneas declarativas) │
└─────────────────────────┬────────────────────────────────────┘
                          │ extiende
┌─────────────────────────▼────────────────────────────────────┐
│ Handler base (CreateEntityHandler / UpdateEntityHandler)      │
│   - orquesta find/validate/map/save                           │
│   - publica EntityCreatedEvent / EntityUpdatedEvent           │
└─────────────────────────┬────────────────────────────────────┘
                          │ EventBus.publish()
┌─────────────────────────▼────────────────────────────────────┐
│ Listener (EntityCreatedActivityHandler / EntityUpdated...)    │
│   - calcula changes (sólo updates)                            │
│   - escribe en event_activity con el mismo EntityManager      │
└──────────────────────────────────────────────────────────────┘
```

### Atomicidad

El `EntityManager` del comando de origen viaja dentro del evento de dominio. El listener escribe el log con ese mismo manager → mismo `transaction`. Si el log falla, todo se revierte.

### Casos fuera de los handlers base

Las transiciones de estado (`PublishEventHandler`, `CancelEventHandler`, `ArchiveEventHandler`, `ConfirmGuestAttendanceHandler`, `PromoteGuestToContactHandler`, `SubmitPublicRsvpHandler`) no extienden los handlers base. Para estos casos:

- Inyectan `EventBus` directamente.
- Publican un evento ad-hoc (`EventPublishedActivity`, etc.) o reutilizan los genéricos cuando aplique.
- Mismos listeners pueden manejarlos si el contrato del evento es compatible.

**Decidido:** ad-hoc por simplicidad. Cada handler de transición inyecta `EventBus` o `EventActivityLogService` y publica/escribe directamente. Si la duplicación se vuelve dolorosa (≥ 3 handlers con el mismo boilerplate), evaluar un `StateTransitionHandler` abstracto en una iteración posterior.

## Piezas

### Entidad

`src/domain/entities/event-activity.entity.ts`

Columnas mapeadas a snake_case en la tabla `event_activity`. Índice compuesto `idx_event_activity_event_created` sobre `(event_id, created_at)`.

### Enums del dominio

- `src/domain/enums/event-activity-action.enum.ts` — catálogo de acciones (`EVENT_CREATED`, ...).
- `src/domain/enums/event-activity-subject-type.enum.ts` — tipos de subject (`EVENT`, `INVITATION_GROUP`, `GUEST`, `RSVP`).

### Enum de acciones

`src/domain/enums/event-activity-action.enum.ts` — catálogo en [Activity Timeline Domain](../03-domain/activity-timeline-domain.md).

### Servicio de escritura

`src/activity/services/event-activity-log.service.ts`

Único punto de entrada para escribir en `event_activity`. Acepta `EntityManager` opcional. Vive en su propio módulo (`EventActivityModule`) porque será consumido por commands de varios módulos (`events`, `invitations`, `public`, `rsvp`).

```ts
@Injectable()
export class EventActivityLogService {
    async log(input: EventActivityLogInput, entityManager?: EntityManager): Promise<void>;
}
```

### Helper de diff

`src/shared/utils/changes.utils.ts`

Helper puro, sin DI, **genérico** (no depende de activity-timeline). Vive en `shared/utils/` porque es reutilizable por cualquier feature que necesite computar diffs entre snapshots de entidades.

Exporta:

- `FieldChange` — diff de un único campo (`{ from, to }`).
- `EntityChanges` — `Record<string, FieldChange>`. Forma persistida en la columna JSON `changes`.
- `computeChanges<T>(before, after, trackableFields)` — función pura que devuelve `EntityChanges`.

Normaliza Date → ISO string para serialización JSON estable.

### Listas de campos trackeables

- `src/events/constants/event-trackable-fields.ts`
- `src/invitations/constants/guest-trackable-fields.ts`
- `src/invitations/constants/invitation-group-trackable-fields.ts`

Cada lista es una `ReadonlyArray<keyof T>` con los campos cuyo cambio se muestra en el timeline.

### Eventos de dominio

- `src/shared/cqrs/activity/entity-created.event.ts`
- `src/shared/cqrs/activity/entity-updated.event.ts`

Cargan `before` (sólo updates), `after`/`created`, `declaration` (declarada por el subclase vía `declareActivity()`) y el `EntityManager` opcional.

### Listeners

- `src/activity/listeners/entity-created-activity.handler.ts`
- `src/activity/listeners/entity-updated-activity.handler.ts`

Cada uno escucha su evento, ejecuta su pipeline (compute changes en updates, snapshot en creates) y delega en `EventActivityLogService`.

### Hooks en handlers base

`src/shared/cqrs/commands/handlers/create-entity.handler.ts` y `update-entity.handler.ts` exponen:

```ts
// En UpdateEntityHandler
protected declareActivity(...): UpdateEventActivityDeclaration<TEntity> | null;

// En CreateEntityHandler
protected declareActivity(...): CreateEventActivityDeclaration | null;
```

Por defecto retorna `null` — los handlers concretos que no quieren loguear no tienen que hacer nada.

### Declaraciones de activity

- `src/shared/cqrs/activity/update-event-activity-declaration.ts` (con `trackableFields`)
- `src/shared/cqrs/activity/create-event-activity-declaration.ts` (con `snapshot` opcional)

### Endpoint de lectura

```
GET /api/events/:id/timeline?cursor=...&limit=20
```

- Paginación por **cursor** (no offset): los timelines crecen y el offset degrada con tamaño.
- Cursor sugerido: `created_at` + `id` codificados en base64.
- Response: array de activities serializadas + `nextCursor`.

Estructura típica del response item:

```json
{
  "id": "...",
  "createdAt": "2026-05-23T18:32:11.421Z",
  "actor": { "userId": "u-42", "label": "Patricio Quinchaman" },
  "action": "EVENT_UPDATED",
  "subject": { "type": "event", "id": "abc-123", "label": "Casamiento" },
  "changes": { "title": { "from": "Boda", "to": "Casamiento" } },
  "metadata": null
}
```

**Decidido:** la traducción de `action` a copy legible vive en el **frontend**. El backend devuelve datos crudos (`action`, `actor.label`, `subject.label`, `changes`). El frontend mantiene un diccionario de templates por acción. Beneficios: iteración de copy sin redeploy, i18n natural si crece, separación limpia de capas.

## Estructura de archivos

```text
src/
├── domain/
│   ├── entities/
│   │   └── event-activity.entity.ts
│   └── enums/
│       ├── event-activity-action.enum.ts
│       └── event-activity-subject-type.enum.ts
├── database/migrations/
│   └── 1710000000007-CreateEventActivityTable.ts
├── shared/
│   ├── utils/
│   │   ├── changes.utils.ts                 (computeChanges + ChangesMap)
│   │   └── changes.utils.spec.ts
│   └── cqrs/
│       ├── commands/handlers/
│       │   ├── activity-log-config.ts           (update)
│       │   ├── create-activity-log-config.ts    (create)
│       │   ├── create-entity.handler.ts         (modificado)
│       │   └── update-entity.handler.ts         (modificado)
│       └── events/
│           ├── entity-created.event.ts
│           └── entity-updated.event.ts
├── activity/
│   ├── activity.module.ts
│   ├── services/
│   │   └── event-activity-log.service.ts
│   ├── listeners/
│   │   ├── entity-created-activity.handler.ts
│   │   └── entity-updated-activity.handler.ts
│   ├── queries/
│   │   └── get-event-timeline/
│   │       ├── get-event-timeline.query.ts
│   │       ├── get-event-timeline.handler.ts
│   │       └── get-event-timeline.result.ts
│   └── http/
│       └── controllers/get-event-timeline.controller.ts
└── events/
    └── services/
        └── event-trackable-fields.ts        (lista por entidad)
```

Las listas de `trackableFields` por entidad viven cerca de su feature module (events, invitations) porque conocen el dominio de esa entidad. El helper `computeChanges` vive en `shared/utils/` porque es agnóstico al dominio.


## Convenciones

### Inyección del EventBus en handlers base

Los handlers base reciben `EventBus` como parámetro opcional en el constructor. Los handlers concretos deben pasarlo al `super(...)`:

```ts
constructor(
    @InjectRepository(X) protected readonly repository: Repository<X>,
    eventBus: EventBus,
) {
    super(repository, eventBus);
}
```

### Nomenclatura de `subject_type`

Valores fijados: `event`, `invitation_group`, `guest`, `rsvp`. Snake case para mantener consistencia con `event_activity` y `subject_id`/`subject_label`.

### Nomenclatura de actions

- Clave del enum: `SUBJECT_VERB_PAST_TENSE` en mayúsculas (`EVENT_PUBLISHED`).
- Valor almacenado: `snake_case` en minúsculas (`'event_published'`).
- Verbo en pasado: `CREATED`, `UPDATED`, `PUBLISHED`, `CANCELLED`, `ARCHIVED`, `ADDED`, `PROMOTED_TO_CONTACT`, `ATTENDANCE_CONFIRMED`, `SUBMITTED`.
- Consistente con `EventStatus` y demás enums del dominio.

## Pruebas

### Tests del handler base

Cubren:

- Path sin `declareActivity` (no se publica evento).
- Path con `declareActivity` (se publica con el config correcto).
- Snapshot inmutable: mutar `existingEntity` después de tomar `before` no afecta el evento publicado.

### Tests de los listeners

Cubren:

- `EntityUpdatedActivityHandler`: si `changes` está vacío, no escribe.
- `EntityUpdatedActivityHandler`: si `changes` tiene contenido, llama `EventActivityLogService.log` con los datos correctos.
- `EntityCreatedActivityHandler`: escribe siempre, con `changes: null`.
- Si `activityLog.log` arroja, el listener propaga el error (atomicidad).

### Tests de integración

Un test por handler concreto que verifica:

- El comando ejecuta su efecto principal.
- Se crea una fila en `event_activity` con los campos correctos.
- Si el log falla forzando un mock, el cambio principal también se revierte.

## Referencias

- [ADR-004: Activity Timeline](../02-architecture/adr/ADR-004-activity-timeline.md)
- [Activity Timeline Domain](../03-domain/activity-timeline-domain.md)
- [Plan de implementación](../07-status/activity-timeline-implementation-plan.md)
- [CQRS Conventions](../02-architecture/cqrs-conventions.md)
- [Events Module](./events-module.md)
- [Invitations Module](./invitations-module.md)
