# Guest Management Domain

Este documento es la fuente canónica del dominio de invitados, grupos de invitación y RSVP.

## Propósito

Describir el modelo vigente para gestionar invitados en Evently y fijar sus reglas principales de negocio.

## Modelo vigente

```text
Event (1) -> (N) InvitationGroup (1) -> (N) Guest
                     |
                     -> (1) Rsvp
```

## Entidades

### InvitationGroup

Representa la unidad de invitación.

Campos relevantes:

- `invitationCode`
- `invitationLabel`
- `openCompanionCapacity`
- `archivedAt`

Casos comunes:

- invitación individual
- pareja nominada
- familia
- plus-one abierto

### Guest

Representa una persona nominal invitada.

Campos relevantes:

- `fullName`
- `ageGroup` — `child` (0–12) | `teen` (13–17) | `adult` (18–64) | `senior` (65+); default `adult`
- `isGroupContact`
- `email`
- `phone`
- `removedAt`

### Rsvp

Representa la respuesta actual del grupo de invitación.

Campos relevantes:

- `status`
- `confirmedGuestCount`
- `confirmedOpenCompanionCount`
- `confirmedAt`

## Decisiones relevantes

### Soft delete semántico

El dominio usa nombres semánticos en sus columnas de soft delete:

- `InvitationGroup.archivedAt`
- `Guest.removedAt`

La cascada lógica entre grupo e invitados no la resuelve el ORM por sí sola y debe implementarse explícitamente en la capa de aplicación.

### Auditoría futura por actor

Está documentada como evolución futura para:

- `InvitationGroup`
- `Guest`
- `Rsvp`

No forma parte del alcance base actual salvo en `EventEntity`, donde ya existe `createdById` y `updatedById`.

## Invariantes principales

1. Un `InvitationGroup` debe tener al menos un `Guest` activo.
2. Solo un `Guest` activo por grupo puede ser `isGroupContact = true`.
3. El guest con `isGroupContact = true` debe tener al menos un medio de contacto (`email` o `phone`).
4. Existe un único `Rsvp` por grupo.
5. Si `status = confirmed`, los contadores confirmados deben respetar los límites del grupo.
6. Si `status = pending` o `declined`, los contadores confirmados deben ser cero.

## Flujos representativos

### Crear invitación simple

- crear grupo
- crear guest nominal
- crear RSVP inicial en estado pending

### Crear invitación con plus-one

- crear grupo con `openCompanionCapacity > 0`
- crear guest nominal
- crear RSVP inicial

### Agregar guests adicionales a un grupo

El group contact (`isGroupContact: true`) se crea automáticamente al crear el grupo. Los guests adicionales se agregan después como personas nominales del mismo grupo (pareja, hijos, etc.).

Validaciones del handler:

- el grupo debe existir y no estar archivado (`archivedAt IS NULL`)
- el evento del grupo debe pertenecer al usuario autenticado
- `fullName` es obligatorio
- `ageGroup` es opcional; default `adult` si no se provee
- `email` y `phone` son completamente opcionales sin validación cruzada entre sí — los guests adicionales no son el punto de comunicación del grupo, solo se registran para control de asistencia nominal
- no existe límite de guests nominales por grupo; la invariante del RSVP actúa como regulador natural al confirmar asistencia
- se puede agregar a un grupo cuyo RSVP ya está confirmado — no viola ninguna invariante, solo amplía el techo para una futura actualización del RSVP

Diferencia con el group contact:

| | Group contact | Guest adicional |
|---|---|---|
| `isGroupContact` | `true` | `false` |
| `fullName` | obligatorio | obligatorio |
| `email` / `phone` | al menos uno requerido | completamente opcionales |
| Creado por | `CreateInvitationGroupHandler` | `AddGuestHandler` |

### Cambiar el contacto principal del grupo

El contacto principal (`isGroupContact: true`) es el guest de referencia para coordinar el grupo. Puede cambiarse en cualquier momento mediante una operación dedicada.

Validaciones:

- el guest candidato debe pertenecer a un grupo del evento del usuario autenticado
- el guest candidato debe tener al menos `email` o `phone`
- la operación es atómica: se demota al contacto actual y se promueve al nuevo en la misma transacción
- la operación es idempotente: si el guest ya es el contacto, no genera error ni efecto secundario

Diferencia con la edición de datos:

| Operación | Comando | Endpoint | Afecta |
|---|---|---|---|
| Editar datos | `UpdateGuestCommand` | `PATCH /guests/:id` | 1 guest |
| Cambiar contacto | `PromoteGuestToContactCommand` | `PATCH /guests/:id/promote` | 2 guests (swap) |

### Confirmar RSVP público

El handler debe validar:

- que el código exista y el grupo no esté archivado
- que el evento tenga RSVP habilitado
- que `confirmedGuestCount` no exceda los guests activos
- que `confirmedOpenCompanionCount` no exceda `openCompanionCapacity`

## Métricas de dashboard

El agregado de invitados expone métricas como:

- `invitedGroups`
- `invitedGuestCount`
- `openCompanionCapacity`
- `totalInvitedCapacity`
- `pendingGroups`
- `confirmedGroups`
- `declinedGroups`
- `confirmedGuestCount`
- `confirmedOpenCompanionCount`
- `totalConfirmedAttendees`

## Extensibilidad esperada

Este modelo permite crecer sin romper su núcleo:

- seating
- restricciones dietéticas
- historial de respuestas
- decisiones individuales por invitado
- tracking de entrega de invitaciones

## Referencias

- [Estado de implementación](../07-status/implementation-status.md)
- [Especificación MVP](../../../event-invitation-mvp-spec.md)
