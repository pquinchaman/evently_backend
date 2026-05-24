# Activity Timeline Domain

Este documento es la fuente canónica del dominio de timeline de actividad por evento.

## Propósito

Describir el modelo de datos y vocabulario del timeline: qué se registra, cómo se nombra, qué relaciones tiene con el resto del dominio.

## Vocabulario

| Término | Definición |
|---|---|
| **Activity** | Registro persistido de una acción ocurrida en el contexto de un evento. Es la entidad de datos. |
| **Timeline** | Vista/feature de UI que muestra las activities de un evento en orden cronológico. No es una entidad. |
| **Action** | El verbo enumerado que clasifica la activity (`EVENT_PUBLISHED`, `GUEST_ADDED`, ...). |
| **Actor** | Usuario que ejecutó la acción. Puede ser `null` para acciones de invitados públicos. |
| **Subject** | Entidad afectada por la acción (un event, un guest, un invitation_group). |
| **Scope** | Evento al que pertenece la activity. Siempre presente. El timeline es siempre por-evento. |
| **Changes** | Diff campo-a-campo (only `EVENT_UPDATED`, `GUEST_UPDATED`, ...). `null` en creaciones y transiciones. |
| **Snapshot** | Foto opcional de campos relevantes al momento de una creación. Se guarda en `metadata`. |

### Por qué "Activity" y no "AuditLog"

- "AuditLog" sugiere compliance/legal; "Activity" sugiere lectura humana en UI.
- El producto presenta el feature como "Timeline del evento", lo que refuerza la semántica de actividad, no de auditoría.

## Relación con el dominio existente

```text
Event (1) -> (N) Activity
              |
              -> Actor (User, opcional)
              -> Subject (Event | InvitationGroup | Guest | Rsvp)
```

El `Subject` puede ser el propio Event (cuando la acción es sobre el evento mismo) o cualquier entidad descendiente. El `Scope` es **siempre** un Event.

## Modelo de datos

### Entidad `event_activity`

| Columna | Tipo | Nullable | Descripción |
|---|---|---|---|
| `id` | UUID | no | PK |
| `event_id` | UUID | no | FK → events.id (scope, indexado) |
| `actor_user_id` | UUID | sí | FK → users.id; null para acciones de invitados públicos |
| `actor_label` | VARCHAR(200) | no | Nombre denormalizado del actor; sobrevive a borrados |
| `action` | ENUM | no | Verbo enumerado de la acción |
| `subject_type` | VARCHAR(50) | no | `event` \| `invitation_group` \| `guest` \| `rsvp` |
| `subject_id` | UUID | sí | ID de la entidad afectada; null si no aplica |
| `subject_label` | VARCHAR(200) | sí | Etiqueta denormalizada del subject |
| `changes` | JSON | sí | `{ field: { from, to } }` sólo en `*_UPDATED` |
| `metadata` | JSON | sí | Snapshot opcional u otros datos contextuales |
| `created_at` | TIMESTAMP | no | Indexado junto a `event_id` |

### Decisiones de diseño

- **Denormalización de labels**: `actor_label` y `subject_label` se copian al momento del log. Si el invitado se borra o renombra, el timeline conserva la historia legible.
- **`actor_user_id` nullable**: necesario para acciones del público (RSVP por código, sin autenticación).
- **`subject_id` nullable**: ciertas acciones futuras pueden no tener subject específico (ej. import masivo de invitados).
- **Índice compuesto `(event_id, created_at DESC)`**: la query del 99% de los casos es "dame el timeline del evento X paginado".
- **`changes` y `metadata` como JSON**: flexibilidad sin pagar el costo de tablas auxiliares. El payload típico es < 1 KB.

### Política de retención

**Forever** — no se borran filas en el MVP.

**Razones:**

- Evently es B2C; cada evento es finito y genera ~500 filas (estimado conservador).
- Para 10.000 eventos se llega a ~5M filas, volumen perfectamente manejable por MySQL con el índice compuesto.
- Cuando el volumen lo justifique, agregar retención es una migración aislada (un cron que borra filas con `created_at` anterior a un umbral). No bloquea el diseño actual.

**Trigger para revisar:**

- Tabla `event_activity` > 5M filas, o
- Costos de storage medibles, o
- Degradación notable en queries del endpoint de timeline.

## Catálogo de acciones

Las acciones siguen la convención `SUBJECT_VERB_PAST_TENSE` para las claves del enum y `snake_case` en minúsculas para los valores almacenados en la base de datos. Esto matchea la convención del resto de enums del dominio (ej. `EventStatus.DRAFT = 'draft'`).

Todas viven en el mismo enum `EventActivityAction` en `src/domain/enums/event-activity-action.enum.ts`.

### Eventos

| Acción | Origen | `changes` | Notas |
|---|---|---|---|
| `EVENT_CREATED` | `CreateEventHandler` | no | Snapshot inicial en `metadata` |
| `EVENT_UPDATED` | `UpdateEventHandler` | sí | Diff de campos trackeados |
| `EVENT_PUBLISHED` | `PublishEventHandler` | no | Transición DRAFT → PUBLISHED |
| `EVENT_CANCELLED` | `CancelEventHandler` | no | Transición * → CANCELLED |
| `EVENT_ARCHIVED` | `ArchiveEventHandler` | no | Transición * → ARCHIVED |

### Grupos de invitación

| Acción | Origen | `changes` | Notas |
|---|---|---|---|
| `INVITATION_GROUP_CREATED` | `CreateInvitationGroupHandler` | no | Snapshot del alias + capacidad |
| `INVITATION_GROUP_UPDATED` | `UpdateInvitationGroupHandler` | sí | Diff de campos trackeados |

### Invitados

| Acción | Origen | `changes` | Notas |
|---|---|---|---|
| `GUEST_ADDED` | `AddGuestHandler` | no | Snapshot del nombre + ageGroup |
| `GUEST_UPDATED` | `UpdateGuestHandler` | sí | Diff de campos trackeados |
| `GUEST_PROMOTED_TO_CONTACT` | `PromoteGuestToContactHandler` | no | Cambia el contact del invitation_group |
| `GUEST_ATTENDANCE_CONFIRMED` | `ConfirmGuestAttendanceHandler` | no | Confirmación desde el dashboard del organizador |

### RSVP público

| Acción | Origen | `changes` | Notas |
|---|---|---|---|
| `RSVP_SUBMITTED` | `SubmitPublicRsvpHandler` | no | `actor_user_id = null`; `actor_label` = nombre del invitado público |

### Granularidad de updates

**Una sola activity por request, con `changes` multi-campo.**

Si `UpdateEventHandler` recibe 5 campos cambiados en una misma request, se registra **una** fila con los 5 campos en el JSON de `changes`. Razones:

- Narrativa unificada: el frontend muestra "actualizó el evento — cambió título, fecha y lugar" en una sola línea del timeline.
- Más compacto en almacenamiento y queries.
- Refleja la intención del usuario: una edición = un evento, aunque toque varios campos.

## Campos trackeables por entidad

Las listas explícitas viven en código como constantes, pero su intención se documenta acá.

### Event

Trackeables (cambios visibles en timeline):

- `title`, `eventType`, `startsAt`, `endsAt`, `timeZone`, `locationName`, `locationAddress`, `description`, `rsvpEnabled`

No trackeables (filtrados del timeline):

- `slug` (derivado del título)
- `status` (tiene sus propias actions de transición)
- `updatedById`, `updatedAt`, `createdAt`, `createdById`, `ownerId` (auditoría técnica)

### Guest

Trackeables:

- `fullName`, `ageGroup`, `email`, `phone`

> Notá que la entidad usa `fullName` (no `firstName`/`lastName` separados).

No trackeables:

- `willAttend` — tiene su propia action `GUEST_ATTENDANCE_CONFIRMED` vía `PATCH /api/guests/:id/attendance`. Incluirlo acá generaría doble logging.
- `isGroupContact` — tiene su propia action `GUEST_PROMOTED_TO_CONTACT` vía `PATCH /api/guests/:id/promote`. Mismo motivo.
- IDs internos y timestamps de auditoría.

### InvitationGroup

Trackeables:

- `invitationLabel`, `openCompanionCapacity`

No trackeables:

- `invitationCode` — inmutable post-creación (es la URL pública del invitado, no puede cambiar).
- `archivedAt` — corresponde a una transición de estado, no a un update general.

## Reglas de actor

| Origen de la acción | `actor_user_id` | `actor_label` |
|---|---|---|
| Comando autenticado por organizador | ID del usuario | Nombre completo del usuario |
| Comando autenticado por colaborador (futuro B2B) | ID del colaborador | Nombre completo del colaborador |
| Confirmación pública por código de invitación | `null` | Nombre del invitado público que confirmó |
| Acción del sistema (futuros jobs automáticos) | `null` | `"Sistema"` o etiqueta específica del job |

### Resolución de `actor_label`

**Payload explícito.** Cada `*Command` recibe `actorLabel` como campo del payload, resuelto en el controller a partir del `CurrentUser`.

Razones:

- Sin acoplamiento entre la infraestructura CQRS y la resolución de identidad.
- Sin lookups adicionales en el listener (cero queries extra al loguear).
- Para acciones del público (RSVP por código), el `actorLabel` se setea con el nombre del invitado que confirmó.

## Referencias

- [ADR-004: Activity Timeline](../02-architecture/adr/ADR-004-activity-timeline.md)
- [Activity Timeline Module](../04-modules/activity-timeline-module.md)
- [Event Lifecycle States](./event-lifecycle-states.md)
- [Guest Management Domain](./guest-management-domain.md)
