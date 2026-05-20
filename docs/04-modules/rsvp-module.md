# RSVP Module

Este documento es la fuente canónica del módulo de RSVP.

## Propósito

El módulo `rsvp` concentra los casos de uso de consulta y gestión de RSVP desde la perspectiva del organizador del evento.

## Alcance actual

### Endpoints implementados

- `GET /api/rsvp/overview` - Resumen de RSVP de todos los eventos habilitados del usuario autenticado

### Estado funcional

- Consulta agregada de RSVP por organizador: retorna todos los eventos con `rsvpEnabled: true` en estado distinto de `archived`, ordenados por fecha de inicio descendente
- Por cada evento expone los invitation groups activos con sus guests no removidos y el estado de RSVP del grupo
- El campo `willAttend` de cada guest refleja la intención de asistencia registrada

## Estructura del módulo

```text
src/rsvp/
├── queries/
│   └── get-rsvp-overview/
│       ├── get-rsvp-overview.query.ts
│       └── get-rsvp-overview.handler.ts
├── http/
│   ├── controllers/
│   │   └── get-rsvp-overview.controller.ts
│   └── responses/
│       └── rsvp-overview.response.dto.ts
└── rsvp.module.ts
```

## Contrato de respuesta — `GET /api/rsvp/overview`

```typescript
RsvpOverviewEventItem {
    eventId: string
    eventTitle: string
    eventStartsAt: string          // ISO 8601 UTC
    eventTimeZone: string          // IANA timezone
    eventLocationName: string | null
    groups: RsvpOverviewGroupItem[]
}

RsvpOverviewGroupItem {
    groupId: string
    invitationLabel: string | null
    invitationCode: string
    openCompanionCapacity: number
    rsvpStatus: RsvpStatus         // pending | confirmed | declined
    confirmedOpenCompanionCount: number
    confirmedAt: string | null     // ISO 8601 UTC
    guests: RsvpOverviewGuestItem[]
}

RsvpOverviewGuestItem {
    guestId: string
    fullName: string
    ageGroup: GuestAgeGroup
    isGroupContact: boolean
    willAttend: boolean | null     // null = sin respuesta, true = asistirá, false = no asistirá
}
```

## Reglas de negocio activas

1. El acceso es autenticado mediante JWT.
2. Solo se retornan eventos del usuario autenticado (`ownerId`).
3. Solo se retornan eventos con `rsvpEnabled: true`.
4. Los eventos en estado `archived` quedan excluidos del overview.
5. Solo se exponen invitation groups no archivados (`archivedAt IS NULL`).
6. Solo se exponen guests no removidos (`removedAt IS NULL`).
7. Los eventos sin grupos activos quedan excluidos de la respuesta.
8. El orden es `startsAt DESC` por evento y `createdAt ASC` por grupo e invitado.
9. Si un grupo no tiene RSVP asociado, `rsvpStatus` se resuelve como `pending` y `confirmedOpenCompanionCount` como `0`.

## Backlog inmediato del módulo

- Registro de respuesta de RSVP desde el invitado (`PATCH /api/rsvp/:code`)
- Resumen público del evento con código de invitación
- Tests de integración del flujo de RSVP (pendiente → confirmado / rechazado)

## Referencias

- [Estado de implementación](../07-status/implementation-status.md)
- [Invitations Module](./invitations-module.md)
- [CQRS Conventions](../02-architecture/cqrs-conventions.md)
