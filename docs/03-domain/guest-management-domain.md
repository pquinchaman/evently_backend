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
- `contactEmail`
- `contactPhone`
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
- `ageGroup`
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
3. Existe un único `Rsvp` por grupo.
4. Si `status = confirmed`, los contadores confirmados deben respetar los límites del grupo.
5. Si `status = pending` o `declined`, los contadores confirmados deben ser cero.

## Flujos representativos

### Crear invitación simple

- crear grupo
- crear guest nominal
- crear RSVP inicial en estado pending

### Crear invitación con plus-one

- crear grupo con `openCompanionCapacity > 0`
- crear guest nominal
- crear RSVP inicial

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
