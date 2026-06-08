# RSVP Module

Este documento es la fuente canónica del módulo de RSVP.

## Propósito

El módulo `rsvp` concentra los casos de uso de consulta y gestión de RSVP desde la perspectiva del organizador del evento. El flujo de respuesta pública del invitado pertenecerá al módulo `public` (pendiente).

## Alcance actual

### Endpoints implementados

- `GET /api/rsvp/overview` — Resumen agregado cross-event con conteos de asistencia
- `GET /api/rsvp/overview/:eventId` — Detalle de RSVP de un evento con grupos y guests

El registro de asistencia del organizador (`PATCH /api/guests/:id/attendance`) vive en el módulo `invitations` junto al resto de operaciones sobre guests.

### Estado funcional

- Consulta de lista resumida: conteos de asistencia por evento (`totalGuests`, `confirmedGuests`, `declinedGuests`, `pendingGuests`, `confirmedOpenCompanions`, `confirmationRate`) — implementada como SQL agregado con `getRawMany()`
- Consulta de detalle por evento: grupos activos con guests no removidos y estado de RSVP del grupo
- El campo `isAttending` de cada guest refleja la intención de asistencia registrada por el organizador

## Estructura del módulo

```text
src/rsvp/
├── queries/
│   ├── get-rsvp-overview/
│   │   ├── get-rsvp-overview.query.ts
│   │   └── get-rsvp-overview.handler.ts
│   └── get-rsvp-event-detail/
│       ├── get-rsvp-event-detail.query.ts
│       └── get-rsvp-event-detail.handler.ts
├── http/
│   ├── controllers/
│   │   ├── get-rsvp-overview.controller.ts
│   │   └── get-rsvp-event-detail.controller.ts
│   └── responses/
│       └── rsvp-overview.response.dto.ts
└── rsvp.module.ts
```

## Contrato de respuesta — `GET /api/rsvp/overview`

```typescript
RsvpEventSummaryItem {
    eventId: string
    eventTitle: string
    eventStartsAt: string              // ISO 8601 UTC
    eventTimeZone: string              // IANA timezone
    eventLocationName: string | null
    totalGuests: number
    confirmedGuests: number            // isAttending === true
    declinedGuests: number             // isAttending === false
    pendingGuests: number              // isAttending === null
    confirmedOpenCompanions: number    // sum(rsvp.confirmedCompanions) de grupos confirmed
    confirmationRate: number           // round(confirmed / total * 100), 0 si total === 0
}
```

## Contrato de respuesta — `GET /api/rsvp/overview/:eventId`

```typescript
RsvpEventDetailItem {
    eventId: string
    eventTitle: string
    eventStartsAt: string
    eventTimeZone: string
    eventLocationName: string | null
    groups: RsvpOverviewGroupItem[]
}

RsvpOverviewGroupItem {
    groupId: string
    label: string | null
    code: string
    companionLimit: number
    rsvpStatus: RsvpStatus             // pending | confirmed | declined
    confirmedCompanions: number
    confirmedAt: string | null         // ISO 8601 UTC
    guests: RsvpOverviewGuestItem[]
}

RsvpOverviewGuestItem {
    guestId: string
    fullName: string
    ageGroup: GuestAgeGroup
    isGroupContact: boolean
    isAttending: boolean | null        // null = sin respuesta, true = asistirá, false = no asistirá
}
```

## Reglas de negocio activas

### `GET /api/rsvp/overview`
1. El acceso es autenticado mediante JWT.
2. Se retornan eventos del workspace activo del usuario **o** eventos donde el usuario es colaborador (`event_collaborators`). Ambos criterios combinados con OR.
3. Solo se retornan eventos con `canRsvp: true`.
4. Los eventos en estado `archived` quedan excluidos.
5. Solo se incluyen eventos con al menos un invitation group activo (`HAVING COUNT(group) > 0`).
6. El orden es `startsAt DESC`.
7. Implementado como SQL agregado — no carga entidades completas.

### `GET /api/rsvp/overview/:eventId`
1. El acceso es autenticado mediante JWT.
2. Valida acceso vía `EventAccessService.authorize()` con `EventAction.VIEW` — permite acceso a owner del workspace, miembros con rol y colaboradores directos del evento.
3. Retorna 404 si el evento no existe.
4. Solo expone invitation groups no archivados (`archivedAt IS NULL`).
5. Solo expone guests no removidos (`removedAt IS NULL`).
6. El orden es `createdAt ASC` para grupos e invitados.
7. Si un grupo no tiene RSVP asociado, `rsvpStatus` se resuelve como `pending` y `confirmedCompanions` como `0`.

## Módulo relacionado

El flujo de confirmación pública del invitado (sin autenticación) está implementado en el módulo `public` (`src/public/`). Ver [Public Module](./public-module.md).

## Backlog

- Tests de integración del flujo completo de RSVP

## Referencias

- [Estado de implementación](../07-status/implementation-status.md)
- [Invitations Module](./invitations-module.md)
- [CQRS Conventions](../02-architecture/cqrs-conventions.md)
