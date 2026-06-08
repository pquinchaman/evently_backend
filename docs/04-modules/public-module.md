# Public Module

Este documento es la fuente canónica del módulo `public`.

## Propósito

El módulo `public` expone endpoints sin autenticación JWT para dos flujos:

1. **Flujo del invitado**: consulta de invitación y envío de respuesta RSVP, controlado por el `invitationCode` único del grupo.
2. **Link de seguimiento**: consulta pública del estado de un evento por token de seguimiento generado por el organizador.

## Alcance actual

### Endpoints implementados

- `GET /api/public/invite/:invitationCode` — Consulta de invitación pública
- `POST /api/public/invite/:invitationCode/rsvp` — Envío de respuesta RSVP
- `GET /p/event/:token` — Consulta pública del estado del evento por token de seguimiento

## Estructura del módulo

```text
src/public/
├── queries/
│   ├── get-public-invite/
│   │   ├── get-public-invite.query.ts
│   │   └── get-public-invite.handler.ts
│   └── find-event-by-share-token/
│       ├── find-event-by-share-token.query.ts
│       ├── find-event-by-share-token.handler.ts
│       └── find-event-by-share-token.result.ts
├── commands/
│   └── submit-public-rsvp/
│       ├── submit-public-rsvp.command.ts
│       └── submit-public-rsvp.handler.ts
├── http/
│   ├── controllers/
│   │   ├── get-public-invite.controller.ts
│   │   ├── submit-public-rsvp.controller.ts
│   │   └── get-event-by-share-token.controller.ts
│   ├── requests/
│   │   └── submit-public-rsvp.request.dto.ts
│   └── responses/
│       └── public-invite.response.ts
└── public.module.ts
```

## Contrato de respuesta — `GET /api/public/invite/:invitationCode`

```typescript
PublicInviteResponse {
    event: {
        title: string
        type: string                 // 'wedding' | 'birthday' | 'corporate' | ...
        startsAt: string             // ISO 8601 UTC
        timeZone: string             // IANA timezone
        venueName: string | null
        venueAddress: string | null
        workspaceName: string        // nombre del workspace organizador
        workspaceLogoUrl: string | null  // logo del workspace organizador
    }
    invitationGroup: {
        code: string
        label: string | null
        companionLimit: number
        rsvp: {
            status: RsvpStatus       // 'pending' | 'confirmed' | 'declined'
            confirmedGuestCount: number
            confirmedCompanions: number
            confirmedAt: string | null   // ISO 8601 UTC
        }
        guests: {
            id: string
            fullName: string
            ageGroup: GuestAgeGroup
            isGroupContact: boolean
            isAttending: boolean | null
        }[]
    }
}
```

## Contrato de request — `POST /api/public/invite/:invitationCode/rsvp`

```typescript
SubmitPublicRsvpRequestDto {
    status: 'confirmed' | 'declined'    // requerido; 'pending' no es submittable
    confirmedCompanions: number          // requerido; integer >= 0
    guestAttendance: {
        guestId: string                  // UUID
        isAttending: boolean
    }[]                                  // requerido; puede ser [] al declinar
}
```

La respuesta tiene el mismo shape que el GET.

## Reglas de negocio

### `GET /api/public/invite/:invitationCode`

1. El grupo debe existir y no estar archivado (`archivedAt IS NULL`). Si no existe → **404**.
2. El evento asociado debe tener `status = 'published'`. Si no → **410 Gone** (`"El evento aún no está disponible"`).
3. El evento debe tener `canRsvp = true`. Si no → **410 Gone** (`"Las confirmaciones están cerradas"`).
4. Los guests se filtran excluyendo removidos (`removedAt IS NULL`).

### `POST /api/public/invite/:invitationCode/rsvp`

1. Aplican las mismas validaciones de acceso que el GET.
2. Si `status = 'confirmed'`:
   - `confirmedCompanions` no puede superar `companionLimit` → 400.
   - Cada `guestId` en `guestAttendance` debe pertenecer al grupo → 400.
   - Actualiza `isAttending` en los guests listados en `guestAttendance`.
   - `confirmedGuestCount` = cantidad de entradas en `guestAttendance` donde `isAttending: true`.
3. Si `status = 'declined'`:
   - `guestAttendance` se ignora.
   - Fuerza `isAttending = false` en todos los guests activos del grupo.
   - `confirmedGuestCount = 0`, `confirmedCompanions = 0`.
4. Upsert de `RsvpEntity`: si el grupo no tiene RSVP crea uno nuevo; si ya existe lo actualiza.
5. Siempre registra `confirmedAt = now()` al guardar.
6. Permite re-envío: el invitado puede cambiar su respuesta cuantas veces quiera mientras el evento esté publicado.

## Decisiones de diseño

### Sin JWT, acceso por código

El `invitationCode` (`INV-XXXXXX`) actúa como token de acceso de facto. Es único, opaco y suficientemente largo para ser impredecible. No se expone en URLs de eventos públicos sino que se comparte directamente con el invitado (SMS, email, WhatsApp).

### Respuesta idéntica al GET

El POST devuelve el mismo shape que el GET para que el cliente frontend actualice su estado local directamente sin hacer una segunda petición.

### `SubmitPublicRsvpHandler` inyecta `GetPublicInviteHandler`

El handler de comando reutiliza el método `toResponse()` del query handler para construir la respuesta. Evita duplicar la lógica de serialización entre ambos.

## Contrato de respuesta — `GET /p/event/:token`

```typescript
EventShareResponse {
    id: string
    title: string
    status: EventStatus              // 'draft' | 'published' | 'cancelled' | 'archived'
    startsAt: string                 // ISO 8601 UTC
    endsAt: string | null            // ISO 8601 UTC
    timeZone: string                 // IANA timezone
    venueName: string | null
    venueAddress: string | null
    confirmedRsvpCount: number       // suma de confirmed_guest_count (personas)
    pendingGroupCount: number        // grupos de invitación sin respuesta
    declinedGroupCount: number       // grupos de invitación que declinaron
    workspaceName: string
    workspaceLogoUrl: string | null
    organizerMessage: string | null  // mensaje libre del organizador al generar el token
}
```

Token inválido, revocado (`revokedAt IS NOT NULL`) o evento no encontrado → 404 sin revelar existencia.

## Reglas de negocio — `GET /p/event/:token`

1. El token debe existir y no estar revocado (`revokedAt IS NULL`).
2. No se valida `event.status` — el organizador puede compartir el link de un evento en cualquier estado.
3. `confirmedRsvpCount` cuenta personas confirmadas (suma de `rsvp.confirmed_guest_count`).
4. `pendingGroupCount` y `declinedGroupCount` cuentan grupos (invitation groups), no personas.
5. No expone lista de invitados, emails ni datos personales.

## Backlog

- Rate limiting en todos los endpoints para prevenir abuso.
- Tests de integración del flujo completo (GET → POST confirmed → POST declined → re-submit).

## Referencias

- [Estado de implementación](../07-status/implementation-status.md)
- [RSVP Module](./rsvp-module.md)
- [Invitations Module](./invitations-module.md)
