# Activity Timeline Module

Este documento describe la arquitectura técnica del feature de timeline de actividad.

## Propósito

Servir como referencia para implementadores y reviewers: dónde vive cada pieza, cómo se integran, qué se inyecta dónde.

## Alcance

- Entidad de persistencia `event_activity`.
- Servicios y helpers para escribir activities.
- Contrato opt-in para handlers base (`ICreateActivityLoggable`, `IUpdateActivityLoggable`).
- Listeners de los eventos de dominio (`EventActivityCreatedEvent`, `EventActivityUpdatedEvent`).
- Endpoint de lectura `GET /events/:id/timeline`.

Queda fuera del alcance:

- Notificaciones push o emails derivados (otros listeners independientes los pueden consumir más adelante).
- UI del timeline (vive en el frontend).

## Arquitectura

```text
┌──────────────────────────────────────────────────────────────┐
│ Handler concreto (CreateEventHandler, UpdateEventHandler, ...) │
│   - implements ICreateActivityLoggable / IUpdateActivityLoggable│
│   - inyecta EventBus                                          │
│   - overridea afterCreate / afterUpdate                       │
│   - en el hook: this.eventBus.publish(EventActivityCreatedEvent)│
└─────────────────────────┬────────────────────────────────────┘
                          │ extiende
┌─────────────────────────▼────────────────────────────────────┐
│ Handler base (CreateEntityHandler / UpdateEntityHandler)      │
│   - orquesta find/validate/map/save                           │
│   - expone hooks afterCreate / afterUpdate (no-op por defecto)│
└─────────────────────────┬────────────────────────────────────┘
                          │ EventBus.publish() (desde el handler concreto)
┌─────────────────────────▼────────────────────────────────────┐
│ Listener (EventActivityCreatedHandler / EventActivityUpdated…)│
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

Único punto de entrada para escribir en `event_activity`. Acepta `EntityManager` opcional. Vive en `ActivityModule` — hub centralizado de logging de actividad del dominio. Exporta `EventActivityLogService` para los módulos que inyectan el servicio directamente (actualmente sólo `PublicModule`).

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

- `src/domain/activity/event-activity-created.event.ts`
- `src/domain/activity/event-activity-updated.event.ts`

Cargan `created` (creates) o `before`/`after` (updates), `activityConfig` tipado con el config del dominio y el `EntityManager` opcional para atomicidad.

### Listeners

- `src/activity/listeners/event-activity-created.handler.ts` — `EventActivityCreatedHandler`
- `src/activity/listeners/event-activity-updated.handler.ts` — `EventActivityUpdatedHandler`

Cada uno escucha su evento por clase (`@EventsHandler(EventActivityCreatedEvent)`), ejecuta su pipeline (compute changes en updates, `changes: null` en creates) y delega en `EventActivityLogService`.

### Opt-in de activity logging en handlers base

Los handlers concretos que quieren loguear actividad:

1. Implementan `ICreateActivityLoggable` o `IUpdateActivityLoggable` (de `shared/cqrs/activity-logging/`).
2. Inyectan `EventBus` en su propio constructor.
3. Sobreescriben `afterCreate` o `afterUpdate`.
4. En el hook, llaman `this.eventBus.publish(new EventActivityCreatedEvent(...))`.

```ts
@Injectable()
@CommandHandler(CreateEventCommand)
export class CreateEventHandler
    extends CreateEntityHandler<EventEntity, CreateEventCommandPayload, CreateEventCommand, Ctx>
    implements ICreateActivityLoggable<EventEntity, CreateEventCommandPayload>
{
    constructor(
        @InjectRepository(EventEntity) protected readonly repository: Repository<EventEntity>,
        private readonly eventBus: EventBus,
    ) {
        super(repository);
    }

    resolveActivityConfig(created: EventEntity, payload: CreateEventCommandPayload): CreateEventActivityConfig {
        return { eventId: created.id, actorUserId: payload.ownerId, /* … */ };
    }

    protected override async afterCreate(saved: EventEntity, payload: CreateEventCommandPayload, _ctx: Ctx, entityManager?: EntityManager): Promise<void> {
        this.eventBus.publish(new EventActivityCreatedEvent(saved, this.resolveActivityConfig(saved, payload), entityManager));
    }
}
```

Los handlers que no quieren loguear no implementan la interfaz ni sobreescriben el hook — `afterCreate` / `afterUpdate` son no-ops por defecto.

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
│   ├── enums/
│   │   ├── event-activity-action.enum.ts
│   │   └── event-activity-subject-type.enum.ts
│   └── activity/
│       ├── event-activity-created.event.ts
│       ├── event-activity-updated.event.ts
│       ├── create-event-activity-config.ts
│       └── update-event-activity-config.ts
├── database/migrations/
│   └── 1710000000007-CreateEventActivityTable.ts
├── shared/
│   ├── utils/
│   │   ├── changes.utils.ts                     (computeChanges + ChangesMap)
│   │   ├── changes.utils.spec.ts
│   │   └── repository.utils.ts                  (resolveRepository)
│   └── cqrs/
│       ├── activity-logging/
│       │   ├── create-activity-config.ts
│       │   ├── update-activity-config.ts
│       │   ├── create-activity-loggable.interface.ts
│       │   └── update-activity-loggable.interface.ts
│       ├── commands/handlers/
│       │   ├── create-entity.handler.ts
│       │   └── update-entity.handler.ts
│       └── queries/handlers/
│           ├── find-one-entity.handler.ts
│           ├── find-many-entity.handler.ts
│           └── find-paginated-entity.handler.ts
├── activity/
│   ├── activity.module.ts
│   ├── services/
│   │   └── event-activity-log.service.ts
│   ├── listeners/
│   │   ├── event-activity-created.handler.ts    (EventActivityCreatedHandler)
│   │   └── event-activity-updated.handler.ts    (EventActivityUpdatedHandler)
│   ├── queries/
│   │   └── get-event-timeline/
│   │       ├── get-event-timeline.query.ts
│   │       ├── get-event-timeline.handler.ts
│   │       └── get-event-timeline.result.ts
│   └── http/
│       └── controllers/get-event-timeline.controller.ts
└── events/
    └── constants/
        └── event-trackable-fields.ts            (lista por entidad)
```

Las listas de `trackableFields` por entidad viven cerca de su feature module (events, invitations) porque conocen el dominio de esa entidad. Los eventos de dominio viven en `domain/activity/` — capa de dominio, sin dependencias de infraestructura. El helper `computeChanges` y `resolveRepository` viven en `shared/utils/` porque son agnósticos al dominio.


## Convenciones

### Inyección del EventBus en handlers concretos

Los handlers base no reciben ni inyectan `EventBus`. Cada handler concreto que loguea actividad lo inyecta en su propio constructor y lo usa dentro del hook `afterCreate` / `afterUpdate`:

```ts
constructor(
    @InjectRepository(X) protected readonly repository: Repository<X>,
    private readonly eventBus: EventBus,
) {
    super(repository);  // solo el repository al base handler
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

- Path sin override de `afterCreate` / `afterUpdate` (no se publica evento).
- Path con override que publica evento (se publica con el config correcto).
- Snapshot inmutable: mutar `existingEntity` después de tomar `before` no afecta el evento publicado.

### Tests de los listeners

Cubren:

- `EventActivityUpdatedHandler`: si `changes` está vacío, no escribe.
- `EventActivityUpdatedHandler`: si `changes` tiene contenido, llama `EventActivityLogService.log` con los datos correctos.
- `EventActivityCreatedHandler`: escribe siempre, con `changes: null`.
- Si `activityLog.log` arroja, el listener captura el error y lo emite como log estructurado (ver ADR-004).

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
