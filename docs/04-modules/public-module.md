# Public Module

Este documento es la fuente canónica del módulo `public`.

## Propósito

El módulo `public` expone los endpoints del flujo del invitado: consulta de su invitación y envío de su respuesta RSVP. No requiere autenticación JWT — el acceso está controlado exclusivamente por el `invitationCode` único del grupo de invitación.

## Alcance actual

### Endpoints implementados

- `GET /api/public/invite/:invitationCode` — Consulta de invitación pública
- `POST /api/public/invite/:invitationCode/rsvp` — Envío de respuesta RSVP

## Estructura del módulo

```text
src/public/
├── queries/
│   └── get-public-invite/
│       ├── get-public-invite.query.ts
│       └── get-public-invite.handler.ts
├── commands/
│   └── submit-public-rsvp/
│       ├── submit-public-rsvp.command.ts
│       └── submit-public-rsvp.handler.ts
├── http/
│   ├── controllers/
│   │   ├── get-public-invite.controller.ts
│   │   └── submit-public-rsvp.controller.ts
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
        eventType: string            // 'wedding' | 'birthday' | 'corporate' | ...
        startsAt: string             // ISO 8601 UTC
        timeZone: string             // IANA timezone
        locationName: string | null
        locationAddress: string | null
    }
    invitationGroup: {
        invitationCode: string
        invitationLabel: string | null
        openCompanionCapacity: number
        rsvp: {
            status: RsvpStatus       // 'pending' | 'confirmed' | 'declined'
            confirmedGuestCount: number
            confirmedOpenCompanionCount: number
            confirmedAt: string | null   // ISO 8601 UTC
        }
        guests: {
            id: string
            fullName: string
            ageGroup: GuestAgeGroup
            isGroupContact: boolean
            willAttend: boolean | null
        }[]
    }
}
```

## Contrato de request — `POST /api/public/invite/:invitationCode/rsvp`

```typescript
SubmitPublicRsvpRequestDto {
    status: 'confirmed' | 'declined'    // requerido; 'pending' no es submittable
    confirmedOpenCompanionCount: number  // requerido; integer >= 0
    guestAttendance: {
        guestId: string                  // UUID
        willAttend: boolean
    }[]                                  // requerido; puede ser [] al declinar
}
```

La respuesta tiene el mismo shape que el GET.

## Reglas de negocio

### `GET /api/public/invite/:invitationCode`

1. El grupo debe existir y no estar archivado (`archivedAt IS NULL`).
2. El evento asociado debe tener `status = 'published'`.
3. El evento debe tener `rsvpEnabled = true`.
4. En cualquier caso de acceso inválido se retorna 404 sin revelar existencia del recurso.
5. Los guests se filtran excluyendo removidos (`removedAt IS NULL`).

### `POST /api/public/invite/:invitationCode/rsvp`

1. Aplican las mismas validaciones de acceso que el GET.
2. Si `status = 'confirmed'`:
   - `confirmedOpenCompanionCount` no puede superar `openCompanionCapacity` → 400.
   - Cada `guestId` en `guestAttendance` debe pertenecer al grupo → 400.
   - Actualiza `willAttend` en los guests listados en `guestAttendance`.
   - `confirmedGuestCount` = cantidad de entradas en `guestAttendance` donde `willAttend: true`.
3. Si `status = 'declined'`:
   - `guestAttendance` se ignora.
   - Fuerza `willAttend = false` en todos los guests activos del grupo.
   - `confirmedGuestCount = 0`, `confirmedOpenCompanionCount = 0`.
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

## Backlog

- Rate limiting en ambos endpoints para prevenir abuso.
- Tests de integración del flujo completo (GET → POST confirmed → POST declined → re-submit).

## Referencias

- [Estado de implementación](../07-status/implementation-status.md)
- [RSVP Module](./rsvp-module.md)
- [Invitations Module](./invitations-module.md)
