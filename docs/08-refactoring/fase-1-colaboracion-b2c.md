# Fase 1 — Colaboración B2C

> **Objetivo:** Resolver los tres escenarios de colaboración identificados. Un owner puede
> invitar a otra persona a colaborar en su evento. El cliente real puede reclamar un evento
> creado por una empresa de gestión.
>
> **Estimación:** 6–7 días backend (+ 2–3 días frontend)
> **Prerequisito:** Fase 0 completada
> **Dependencia nueva:** Servicio de email transaccional
> **Estado:** `[ ] No iniciada`

---

## Infraestructura de email transaccional

- [ ] Seleccionar proveedor — **Resend** recomendado (mejor DX, SDK TypeScript nativo)
- [ ] Instalar SDK: `npm install resend`
- [ ] Crear `src/shared/email/email.service.ts`
  - Método `sendEventCollaboratorInvitation(to, eventTitle, inviterName, acceptUrl)`
  - Método `sendEventOwnershipTransfer(to, eventTitle, newOwnerName)`
  - Método `sendEventClaimVerificationCode(to, eventTitle, code, expiresInMinutes)`
  - Método `sendWorkspaceMemberInvitation(to, workspaceName, inviterName, acceptUrl)` — para Fase 2
- [ ] Crear `src/shared/email/email.module.ts` — exportar `EmailService`
- [ ] Agregar variables de entorno: `EMAIL_API_KEY`, `EMAIL_FROM` (ej: `noreply@evently.app`)
- [ ] Registrar `EmailModule` en `AppModule`

> Los templates de email pueden ser HTML simple en esta fase. No se requiere un sistema
> de plantillas sofisticado hasta Fase 3 (branding).

---

## Módulo de colaboradores de evento

- [ ] Crear estructura `src/event-collaborators/`

### Comando: InviteEventCollaborator

- [ ] `InviteEventCollaboratorCommand` + handler
  - Payload: `{ eventId, invitedEmail, role: EventCollaboratorRole, actorId }`
  - `assertCan(actorId, eventId, EventAction.INVITE_COLLABORATOR)`
  - Verificar que no exista ya un registro activo para ese email en ese evento
  - Generar `invitation_token` (UUID v4) con `token_expires_at` = ahora + 7 días
  - Crear registro en `event_collaborators` con `status = PENDING`
  - Enviar email via `EmailService.sendEventCollaboratorInvitation()`
  - Registrar en `event_activity`: `COLLABORATOR_INVITED`

### Comando: AcceptEventCollaboration

- [ ] `AcceptEventCollaborationCommand` + handler
  - Payload: `{ token, actorId? }` — `actorId` puede ser null si el usuario no tenía cuenta
  - Verificar que el token existe y no ha expirado
  - Verificar que el status sea `PENDING`
  - Si el invitado ya tiene cuenta con ese email: vincular `user_id`
  - Si no tiene cuenta: retornar un código de error específico para que el frontend
    redirija al flujo de registro rápido. Al completar el registro, volver a llamar
    este comando con el nuevo `actorId`
  - Cambiar `status = ACTIVE`, limpiar `invitation_token` y `token_expires_at`
  - Registrar en `event_activity`: `COLLABORATOR_ACCEPTED`

### Comando: RejectEventCollaboration

- [ ] `RejectEventCollaborationCommand` + handler
  - Payload: `{ token }`
  - Cambiar `status = REJECTED`

### Comando: RemoveEventCollaborator

- [ ] `RemoveEventCollaboratorCommand` + handler
  - Payload: `{ eventId, collaboratorId, actorId }`
  - Solo el owner del workspace puede remover cualquier colaborador
  - Un co_organizer puede remover colaboradores que él mismo invitó
  - Cambiar `status` del registro o eliminarlo físicamente
  - Registrar en `event_activity`: `COLLABORATOR_REMOVED`

### Query: FindEventCollaborators

- [ ] `FindEventCollaboratorsQuery` + handler
  - Retorna todos los colaboradores del evento con su rol, status, y `user` vinculado si existe
  - `assertCan(actorId, eventId, EventAction.VIEW)`

### Endpoints HTTP

- [ ] `POST   /events/:id/collaborators` — invitar colaborador
- [ ] `GET    /events/:id/collaborators` — listar colaboradores
- [ ] `DELETE /events/:id/collaborators/:collaboratorId` — remover colaborador
- [ ] `POST   /invitations/event/accept` — body: `{ token }` — público, no requiere JWT
- [ ] `POST   /invitations/event/reject` — body: `{ token }` — público, no requiere JWT

---

## Transferencia de propiedad de evento

- [ ] `TransferEventOwnershipCommand` + handler
  - Payload: `{ eventId, newOwnerId, actorId }`
  - `assertCan(actorId, eventId, EventAction.TRANSFER_OWNERSHIP)` — solo workspace owner
  - Verificar que `newOwnerId` es un usuario existente
  - Verificar que el evento no esté en estado `ARCHIVED`
  - Obtener el workspace personal del `newOwnerId`
  - Cambiar `event.workspaceId` al workspace personal del nuevo owner
  - Enviar email de notificación al nuevo owner
  - Registrar en `event_activity`: `OWNERSHIP_TRANSFERRED`
- [ ] Endpoint: `POST /events/:id/transfer` — body: `{ newOwnerId }`

---

## Flujo de claim de evento (Escenario 3)

- [ ] `RequestEventClaimCommand` + handler
  - Payload: `{ eventSlugOrId, requesterId }`
  - Buscar el evento por slug o id
  - Verificar que el evento tenga `contact_email` configurado
  - Verificar que el `requesterId` **no** sea ya el owner del workspace del evento
  - Generar código de 6 dígitos numéricos con expiración de 15 minutos
  - Guardar código (hash) en tabla temporal o campo `claim_code` en event (considerar tabla separada `event_claim_requests`)
  - Enviar código via `EmailService.sendEventClaimVerificationCode()` al `contact_email`
- [ ] `VerifyEventClaimCommand` + handler
  - Payload: `{ eventId, code, requesterId }`
  - Verificar código y expiración
  - Obtener workspace personal del `requesterId`
  - Cambiar `event.workspaceId` al workspace del reclamante
  - Registrar en `event_activity`: `EVENT_CLAIMED`
  - Notificar al owner anterior
  - Invalidar el código
- [ ] Endpoints:
  - `POST /events/:id/claim/request` — body: `{ eventSlugOrId }`
  - `POST /events/:id/claim/verify` — body: `{ code }` — requiere JWT del reclamante

---

## Activity log — nuevos tipos de acción

Agregar al enum `EventActivityAction` en `src/domain/enums/event-activity-action.enum.ts`:

- [ ] `COLLABORATOR_INVITED`
- [ ] `COLLABORATOR_ACCEPTED`
- [ ] `COLLABORATOR_REMOVED`
- [ ] `OWNERSHIP_TRANSFERRED`
- [ ] `EVENT_CLAIMED`

---

## Verificación de Fase 1

- [ ] El owner puede invitar a un usuario con cuenta existente — recibe email con token
- [ ] El invitado acepta y queda con `status = ACTIVE` en `event_collaborators`
- [ ] El co_organizer puede crear/editar invitados y ver RSVPs del evento
- [ ] El viewer solo puede ver el evento, no puede modificar nada
- [ ] El owner puede invitar a un email sin cuenta — el flujo de registro rápido vincula la colaboración
- [ ] El owner puede transferir el evento a otro usuario
- [ ] El nuevo owner del evento tiene acceso completo; el anterior pierde el acceso de owner
- [ ] Un usuario puede reclamar un evento via `contact_email` con código de verificación
- [ ] Los nuevos tipos de acción aparecen en el activity timeline del evento
