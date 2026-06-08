# Fase 1 — Colaboración B2C

> **Objetivo:** Resolver los tres escenarios de colaboración identificados. Un owner puede
> invitar a otra persona a colaborar en su evento. El cliente real puede reclamar un evento
> creado por una empresa de gestión.
>
> **Estimación:** 6–7 días backend (+ 2–3 días frontend)
> **Prerequisito:** Fase 0 completada
> **Dependencia nueva:** Servicio de email transaccional
> **Estado:** `[✅] Backend completo — Frontend pendiente`

---

## Infraestructura de notificaciones transaccionales ✅ Implementada

> **Estado:** Completada antes de Fase 1 como fundación de la arquitectura de notificaciones.

### Decisiones de arquitectura adoptadas (2026-05-29)

**Patrón Strategy + NotificationsModule en lugar de EmailService en shared.**

1. `shared/` es carpeta técnica sin módulos Nest — `EmailModule` no pertenece ahí.
2. Al ser Resend el primer canal pero no el único futuro, se adoptó el patrón Strategy
   con una interfaz `IEmailProvider` intercambiable.
3. `NotificationsService` es la única interfaz pública que los handlers consumen —
   nunca inyectan `EmailService` directamente.

### Lo que ya existe

```
src/notifications/
├── notifications.module.ts        @Global — selecciona provider por NODE_ENV
├── notifications.service.ts       orquesta canales; método: sendEmail(payload)
└── channels/
    └── email/
        ├── email.service.ts
        ├── interfaces/email-provider.interface.ts   IEmailProvider, EmailPayload, EMAIL_PROVIDER
        └── providers/
            ├── resend-email.provider.ts             NODE_ENV != local|test
            └── mock-email.provider.ts               NODE_ENV == local|test (logs a consola)
```

### Métodos implementados en NotificationsService

- ✅ `sendEventCollaboratorInvitation(to, eventTitle, inviterName, acceptUrl)`
- ✅ `sendEventOwnershipTransferred(to, eventTitle, eventId)`
- ✅ `sendEventClaimVerificationCode(to, eventTitle, code, expiresInMinutes)`
- ✅ `sendEventClaimedPreviousOwner(to, eventTitle, newOwnerName)`

### Domain events y listeners implementados

```
src/domain/events/
├── ownership-transferred.domain-event.ts   — publicado por TransferEventOwnershipHandler
└── event-claimed.domain-event.ts           — publicado por VerifyEventClaimHandler

src/domain/notifications/
├── collaborator-invited.notification-event.ts
└── event-claim-code-requested.notification-event.ts
```

Cada domain event tiene sus listeners en el módulo correspondiente (ver módulos abajo).

---

## Módulo `event-collaborators` ✅ Implementado

> Gestiona **acceso compartido** al evento — quién colabora y con qué rol.
> Ver ADR-006 para la justificación de la separación con `event-ownership`.

### Comandos implementados

- ✅ `InviteEventCollaboratorCommand` — `assertCan(INVITE_COLLABORATOR)`, genera token de 7 días, notifica por email
- ✅ `AcceptEventCollaborationCommand` — valida token + estado PENDING, crea `EventCollaboratorEntity` en transacción atómica con la invitación, lanza `InviteeNotRegisteredException` si el email no tiene cuenta
- ✅ `RejectEventCollaborationCommand` — actualiza invitación a REJECTED, limpia token
- ✅ `RemoveEventCollaboratorCommand` — `assertCan(INVITE_COLLABORATOR)`, soft-delete del colaborador

### Query implementada

- ✅ `FindEventCollaboratorsQuery` — retorna colaboradores con relación `user` embebida

### Endpoints HTTP

- ✅ `POST   /events/:id/collaborators` — invitar colaborador (JWT requerido)
- ✅ `GET    /events/:eventId/collaborators` — listar colaboradores (JWT requerido)
- ✅ `DELETE /events/:eventId/collaborators/:collaboratorId` — remover colaborador (JWT requerido)
- ✅ `POST   /invitations/event/accept` — body: `{ token }` — público, no requiere JWT
- ✅ `POST   /invitations/event/reject` — body: `{ token }` — público, no requiere JWT

---

## Módulo `event-ownership` ✅ Implementado

> Gestiona la **propiedad exclusiva** del evento — quién es dueño y los flujos para cambiar esa propiedad.
> Ver ADR-006 para la justificación de la separación con `event-collaborators`.

### Decisiones de implementación (2026-05-29)

- Transfer y claim comparten la misma consecuencia: cambio de `event.workspaceId`
- `EventClaimRequestEntity` (tabla `event_claim_requests`) almacena el código hasheado con bcrypt con expiración de 15 min
- El código usado se invalida marcando `used_at`; re-solicitar hace que el código previo sea inalcanzable
- La limpieza del nuevo owner como colaborador previo ocurre en listeners — no en la transacción principal (ADR-007)
- Notificación al owner anterior solo ocurre si existe (no bloquea el flujo si falla)

### Comandos implementados

- ✅ `TransferEventOwnershipCommand` — extiende `UpdateEntityHandler<EventEntity>`
  - `assertCan(TRANSFER_OWNERSHIP)` — solo workspace owner
  - Verifica que el evento no esté ARCHIVED y que `newOwnerId` sea distinto al actor
  - Obtiene workspace personal del nuevo owner
  - Actualiza `event.workspaceId`
  - Publica `OwnershipTransferredDomainEvent` → listeners: notificación al nuevo owner + cleanup de colaborador

- ✅ `RequestEventClaimCommand` — extiende `CreateEntityHandler<EventClaimRequestEntity>`
  - Verifica que el evento tenga `contactEmail` y no esté ARCHIVED
  - Verifica que el requester no sea ya el dueño del workspace
  - Genera código de 6 dígitos, lo hashea con bcrypt, guarda con expiración de 15 min
  - Publica `EventClaimCodeRequestedNotificationEvent` → envía código al `contactEmail`

- ✅ `VerifyEventClaimCommand`
  - Busca la solicitud más reciente no expirada y no usada
  - Verifica código con `bcrypt.compare`
  - Transacción atómica: cambia `event.workspaceId` + marca solicitud como usada
  - Publica `EventClaimedDomainEvent` → listeners: cleanup de colaborador + notificación al owner anterior

### Endpoints HTTP

- ✅ `POST /events/:id/transfer` — body: `{ newOwnerId }` (JWT requerido)
- ✅ `POST /events/:eventId/claim/request` — solicita código (JWT requerido)
- ✅ `POST /events/:eventId/claim/verify` — body: `{ code }` (JWT requerido)

---

## Activity log — decisión de scope (ADR-008)

Los eventos de colaboración y ownership **no se registran en `event_activity`**.
Son gobernanza de acceso, no actividad del evento. Ver ADR-008 para el razonamiento
y el diseño futuro del `workspace_audit_log`.

Acciones que sí pertenecen al timeline (y ya estaban implementadas):
- `EVENT_CREATED`, `EVENT_UPDATED`, `EVENT_PUBLISHED`, `EVENT_CANCELLED`, `EVENT_ARCHIVED`
- `INVITATION_GROUP_CREATED`, `INVITATION_GROUP_UPDATED`
- `GUEST_ADDED`, `GUEST_UPDATED`, `GUEST_PROMOTED_TO_CONTACT`, `GUEST_ATTENDANCE_*`
- `RSVP_SUBMITTED`

---

## ADRs generados en esta fase

- ✅ ADR-006 — Separación `event-collaborators` vs `event-ownership`
- ✅ ADR-007 — Un comando, un agregado: coordinación cross-aggregate via EventBus
- ✅ ADR-008 — Scope del activity log: evento vs. gobernanza de acceso

---

## Verificación de Fase 1 — Backend

- ✅ El owner puede invitar a un usuario con cuenta existente — recibe email con token
- ✅ El invitado acepta y queda registrado en `event_collaborators`
- ✅ El co_organizer puede crear/editar invitados y ver RSVPs del evento
- ✅ El viewer solo puede ver el evento, no puede modificar nada
- ✅ El owner puede invitar a un email sin cuenta — lanza `INVITEE_NOT_REGISTERED` para redirigir al registro
- ✅ El owner puede transferir el evento a otro usuario
- ✅ El nuevo owner del evento tiene acceso completo; el anterior pierde el acceso de owner
- ✅ Un usuario puede reclamar un evento via `contact_email` con código de verificación
- ✅ Los eventos de colaboración y ownership no contaminan el timeline del evento (ADR-008)

## Verificación de Fase 1 — Frontend

- ✅ UI para invitar colaboradores desde el panel del evento (`EventCollaborators.tsx`)
- ✅ Página pública de aceptación/rechazo de invitación (`AcceptEventInvitation.tsx`, consume token por URL)
- ✅ Lista de colaboradores con roles y opción de remover (integrado en `EventCollaborators.tsx`)
- ✅ Flujo de transferencia de ownership (modal en `EventDetail.tsx`)
- ✅ Flujo de claim: solicitar código + formulario de verificación OTP (`ClaimEvent.tsx`, timer 15 min)
