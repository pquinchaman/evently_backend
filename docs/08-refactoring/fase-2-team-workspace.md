# Fase 2 — Team Workspace (unlock B2B)

> **Objetivo:** Que una empresa de gestión de eventos pueda operar Evently como herramienta de
> trabajo para su equipo. Dashboard agregado, portal de cliente, roles de equipo.
>
> **Estimación:** 7–9 días backend (+ 5–6 días frontend)
> **Prerequisito:** Fase 1 completada
> **Estado:** `[~] En progreso`
>
> **Nota — Activity Log:** Fase 2 no registra actividad en el activity log. Ese flujo
> corresponde a un módulo separado que se integrará en Fase 3.

---

## Gestión de workspaces de equipo

### Decisiones de diseño — validadas en sesión de desarrollo (2026-05-29)

> Estas decisiones surgieron del análisis B2C → B2B y deben respetarse en la implementación.

1. **El workspace personal es un singleton por usuario.** Se crea automáticamente en el registro
   (`RegisterUserHandler`). No puede crearse ni un segundo workspace personal vía API.
   El usuario no elige su nombre — se deriva del nombre completo del usuario.

2. **`POST /workspaces` crea únicamente workspaces de equipo (`type = TEAM`).** El campo `type`
   no forma parte del request body; el endpoint siempre fija `type = TEAM`. En B2C este endpoint
   no existe — se introduce aquí en Fase 2.

3. **El `name` es obligatorio solo para workspaces de equipo.** Los workspaces personales
   no requieren un nombre definido por el usuario.

4. **Queries de lectura ya implementadas en Fase 0** como parte de la infraestructura base:
   - `FindOneWorkspaceQuery` / `FindOneWorkspaceHandler` — reemplaza al `FindWorkspaceQuery` mencionado abajo
   - `FindMyWorkspacesQuery` / `FindMyWorkspacesHandler` — reemplaza al `FindUserWorkspacesQuery`
   - Endpoints `GET /workspaces/mine` y `GET /workspaces/:id` ya están activos

### Comando: CreateTeamWorkspace

> **Decisión de implementación:** El `CreateWorkspaceHandler` existente ya soporta cualquier `type`.
> Se reutiliza con `type = WorkspaceType.TEAM` fijo en el controller — sin nuevo command ni handler.

- [x] `CreateTeamWorkspaceRequestDto` — body: `{ name, contactEmail? }`
- [x] `CreateTeamWorkspaceController` — `POST /workspaces` — fija `type = TEAM`, despacha `CreateWorkspaceCommand`
- [x] `WorkspaceAccessService.assertCan` — jerarquía completa (OWNER → ADMIN → ORGANIZER → VIEWER/CLIENT)

### Comando: UpdateWorkspace

> **Base CQRS:** Usa `UpdateEntityHandler`. Auth en `beforeUpdate` vía `assertCan`.

- [x] `UpdateWorkspaceCommand` — payload: `{ workspaceId, actorId, name?, contactEmail? }`
- [x] `UpdateWorkspaceHandler` — extiende `UpdateEntityHandler<WorkspaceEntity>`
- [x] `UpdateWorkspaceRequestDto` — body: `{ name?, contactEmail? }` (contactEmail acepta null para limpiar)
- [x] `UpdateWorkspaceController` — `PATCH /workspaces/:id`

### Query: FindUserWorkspaces _(ya cubierta — ver nota de diseño arriba)_

- Implementada como `FindMyWorkspacesQuery` / `GET /workspaces/mine`
- En Fase 2 puede extenderse para incluir `rol del usuario` en cada workspace si la UI lo requiere

### Query: FindWorkspace _(ya cubierta — ver nota de diseño arriba)_

- Implementada como `FindOneWorkspaceQuery` / `GET /workspaces/:id`

---

## Workspace switcher — contexto activo en JWT

> **Base CQRS:** No aplica — operación multi-paso de auth (verificar membresía → rotar sesión
> → generar tokens). Plain `ICommandHandler`, mismo patrón que `LoginHandler`.
>
> **Decisión de implementación:** `active_workspace_id` nullable en `auth_sessions`.
> El `RefreshTokenHandler` lo conserva en cada rotación, evitando que un refresh
> resetee el contexto al workspace personal.
> El handler (`SwitchWorkspaceHandler`) vive en `AuthModule`; el controller en `WorkspacesModule`.

- [x] Migración `1750000000014-AddActiveWorkspaceToAuthSessions` — columna `active_workspace_id` nullable con FK a `workspaces`
- [x] `AuthSessionEntity.activeWorkspaceId` — campo nullable
- [x] `SwitchWorkspaceCommand` + `SwitchWorkspaceHandler` en `AuthModule`
  - Verifica membresía activa (owner o workspace_member sin soft-delete)
  - Rota la sesión: nueva con `activeWorkspaceId`, anterior marcada como reemplazada
  - Retorna par de tokens (`LoginResponseDto`)
- [x] `RefreshTokenHandler` — resuelve `activeWorkspaceId` de la sesión; si no hay, cae al workspace personal. Propaga `activeWorkspaceId` en la nueva sesión rotada.
- [x] `JwtStrategy.validate()` — valida membresía activa en cada request:
  - Si `workspace.ownerId === userId` → válido sin query extra (fast path para B2C)
  - Si no → consulta `workspace_members`; 401 si no hay membresía activa
- [x] `SwitchWorkspaceController` — `POST /workspaces/:id/switch` en `WorkspacesModule`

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
