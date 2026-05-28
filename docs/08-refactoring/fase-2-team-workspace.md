# Fase 2 — Team Workspace (unlock B2B)

> **Objetivo:** Que una empresa de gestión de eventos pueda operar Evently como herramienta de
> trabajo para su equipo. Dashboard agregado, portal de cliente, roles de equipo.
>
> **Estimación:** 7–9 días backend (+ 5–6 días frontend)
> **Prerequisito:** Fase 1 completada
> **Estado:** `[ ] No iniciada`

---

## Gestión de workspaces de equipo

### Comando: CreateTeamWorkspace

- [ ] `CreateTeamWorkspaceCommand` + handler
  - Payload: `{ ownerId, name, contactEmail? }`
  - Crear workspace con `type = TEAM`
  - Crear registro en `workspace_members` con `role = OWNER, status = ACTIVE`
  - El creador mantiene su workspace personal (los dos coexisten)
- [ ] Endpoint: `POST /workspaces` — body: `{ name, contactEmail? }`

### Comando: UpdateWorkspace

- [ ] `UpdateWorkspaceCommand` + handler
  - Payload: `{ workspaceId, name?, contactEmail?, actorId }`
  - `assertCan(actorId, workspaceId, WorkspaceAction.UPDATE_SETTINGS)` — owner y admin
- [ ] Endpoint: `PATCH /workspaces/:id`

### Query: FindUserWorkspaces

- [ ] `FindUserWorkspacesQuery` + handler
  - Retorna todos los workspaces donde el usuario es miembro activo
  - Incluye tipo (personal/team), nombre, rol del usuario en cada uno
- [ ] Endpoint: `GET /workspaces` — lista todos los workspaces del usuario autenticado

### Query: FindWorkspace

- [ ] `FindWorkspaceQuery` + handler — detalle de un workspace
- [ ] Endpoint: `GET /workspaces/:id`

---

## Workspace switcher — contexto activo en JWT

- [ ] Endpoint `POST /workspaces/:id/switch`
  - Verifica que el usuario es miembro activo del workspace
  - Genera nuevo par de tokens JWT con `workspaceId` del workspace seleccionado
  - El frontend reemplaza sus tokens y recarga el contexto de workspace
- [ ] El middleware de auth valida que el `workspaceId` del JWT corresponde a un workspace
  donde el usuario tiene membresía activa (previene manipulación del token)

---

## Gestión de miembros del workspace

### Comando: InviteWorkspaceMember

- [ ] `InviteWorkspaceMemberCommand` + handler
  - Payload: `{ workspaceId, invitedEmail, role, actorId }`
  - `assertCan(actorId, workspaceId, WorkspaceAction.MANAGE_MEMBERS)` — owner y admin
  - Verificar que no exista miembro activo con ese email
  - Generar `invitation_token` con expiración de 7 días
  - Crear registro en `workspace_members` con `status = PENDING`
  - Enviar email via `EmailService.sendWorkspaceMemberInvitation()`

### Comandos: Accept / Reject WorkspaceInvitation

- [ ] `AcceptWorkspaceInvitationCommand` + handler
  - Verificar token y expiración
  - Vincular `user_id` si el email tiene cuenta; redirigir a registro si no
  - Cambiar `status = ACTIVE`
- [ ] `RejectWorkspaceInvitationCommand` + handler — cambiar `status = REJECTED`

### Comando: RemoveWorkspaceMember

- [ ] `RemoveWorkspaceMemberCommand` + handler
  - `assertCan(actorId, workspaceId, WorkspaceAction.MANAGE_MEMBERS)`
  - No se puede remover al owner
  - Cambiar `status = SUSPENDED` (no eliminación física para conservar audit trail)

### Comando: UpdateWorkspaceMemberRole

- [ ] `UpdateWorkspaceMemberRoleCommand` + handler
  - Solo el owner puede cambiar roles
  - No se puede cambiar el rol `OWNER`
  - Validar que el nuevo rol sea válido para un team workspace

### Query: FindWorkspaceMembers

- [ ] `FindWorkspaceMembersQuery` + handler
  - Retorna miembros activos y pendientes
  - Incluye: `user` (si existe), `invitedEmail`, `role`, `status`, `invitedBy`
- [ ] Endpoints:
  - `POST   /workspaces/:id/members`
  - `GET    /workspaces/:id/members`
  - `PATCH  /workspaces/:id/members/:memberId`
  - `DELETE /workspaces/:id/members/:memberId`
  - `POST   /invitations/workspace/accept` — body: `{ token }` — público
  - `POST   /invitations/workspace/reject` — body: `{ token }` — público

---

## Dashboard agregado del workspace

- [ ] `FindWorkspaceDashboardQuery` + handler
  - Retorna para el `workspaceId` activo:
    - Conteo de eventos por estado (`draft`, `published`, `cancelled`, `archived`)
    - Lista de eventos próximos (starts_at en los próximos 30 días, ordenado por fecha)
    - Total de invitados confirmados (RSVPs `accepted`) sumados en todos los eventos activos
    - Conteo de eventos agrupados por organizador asignado (workspace member)
- [ ] Endpoint: `GET /workspaces/:id/dashboard`

---

## Asignación de evento a miembro del workspace

- [ ] `AssignEventToMemberCommand` + handler
  - Payload: `{ eventId, memberId, actorId }`
  - `assertCan(actorId, eventId, EventAction.MANAGE_GUESTS)` — owner y admin pueden asignar
  - `memberId` debe ser miembro activo del workspace con rol `ORGANIZER` o superior
  - Crea un registro en `event_collaborators` con `role = CO_ORGANIZER, status = ACTIVE`
    (sin invitación ni token — el admin asigna directamente)
  - Registrar en `event_activity`: `COLLABORATOR_ASSIGNED`
- [ ] Agregar `COLLABORATOR_ASSIGNED` al enum `EventActivityAction`
- [ ] Endpoint: `POST /events/:id/assign` — body: `{ memberId }`

---

## Portal de cliente (acceso externo sin cuenta)

- [ ] Nuevo módulo o extensión del módulo `public/`

### Comando: GenerateClientPortalToken

- [ ] `GenerateClientPortalTokenCommand` + handler
  - Payload: `{ eventId, actorId, expiresInDays? }` — null = sin expiración
  - `assertCan(actorId, eventId, EventAction.MANAGE_GUESTS)` — owner y admin
  - Generar token único para el evento (puede regenerarse si se llama de nuevo)
  - Guardar en nueva columna `client_portal_token` en `events` (agregar en migración
    adicional o incluir en 0005 si aún no se corrió)
  - Retorna la URL del portal: `/p/event/:token`
- [ ] Endpoint: `POST /events/:id/client-portal` — genera o regenera el token

### Query: FindEventByClientPortalToken (endpoint público)

- [ ] `FindEventByClientPortalTokenQuery` + handler
  - Retorna vista de solo lectura del evento: título, fecha, lugar, conteo de confirmados
  - **No expone:** lista nominal de invitados, datos de otros invitados, logs de actividad
  - Sin autenticación requerida
- [ ] Registrar en `event_activity`: `CLIENT_PORTAL_ACCESSED` (actor = anónimo/token)
- [ ] Agregar `CLIENT_PORTAL_ACCESSED` al enum `EventActivityAction`
- [ ] Endpoint: `GET /p/event/:token` — público, sin JWT

---

## Verificación de Fase 2

- [ ] Un usuario puede crear un team workspace
- [ ] El workspace switcher permite moverse entre personal y team workspace (JWT se actualiza)
- [ ] El owner puede invitar miembros al workspace con roles diferentes
- [ ] Un organizer ve solo los eventos que tiene asignados
- [ ] Un admin ve todos los eventos del workspace
- [ ] El dashboard del workspace muestra conteos agregados correctos
- [ ] El admin puede asignar directamente un evento a un organizer del workspace
- [ ] El owner genera un link de portal de cliente para un evento
- [ ] El portal de cliente es accesible sin cuenta y muestra vista de solo lectura
- [ ] El portal de cliente no expone la lista nominal de invitados
