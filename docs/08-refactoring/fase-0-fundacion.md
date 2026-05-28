# Fase 0 — Fundación del modelo

> **Objetivo:** Migrar el modelo de datos y centralizar la autorización sin cambiar ningún
> comportamiento visible para el usuario. Al terminar, el producto funciona exactamente igual
> que hoy pero sobre la arquitectura correcta.
>
> **Estimación:** 6–8 días
> **Prerequisito:** ninguno
> **Estado:** `[ ] No iniciada`

---

## Base de datos — esquema completo

### `users` — sin cambios
```sql
id            VARCHAR(36)  PK UUID
first_name    VARCHAR(100) NOT NULL
last_name     VARCHAR(100) NOT NULL
full_name     VARCHAR(200) NOT NULL
email         VARCHAR(255) NOT NULL UNIQUE
password      VARCHAR(255) NOT NULL
created_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
updated_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
deleted_at    TIMESTAMP    NULL
```

### `auth_sessions` — sin cambios
```sql
-- campos existentes sin modificación
```

### `workspaces` ← NUEVA
```sql
id            VARCHAR(36)  PK UUID
name          VARCHAR(200) NOT NULL
type          ENUM('personal','team')  NOT NULL  DEFAULT 'personal'
slug          VARCHAR(255) NOT NULL UNIQUE
owner_id      VARCHAR(36)  NOT NULL  FK → users.id  CASCADE DELETE
contact_email VARCHAR(255) NULL
logo_url      VARCHAR(500) NULL
created_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
updated_at    TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
```

### `workspace_members` ← NUEVA
```sql
id               VARCHAR(36)  PK UUID
workspace_id     VARCHAR(36)  NOT NULL  FK → workspaces.id  CASCADE DELETE
user_id          VARCHAR(36)  NULL      FK → users.id       CASCADE DELETE
invited_email    VARCHAR(255) NOT NULL
role             ENUM('owner','admin','organizer','viewer','client')  NOT NULL
invited_by_id    VARCHAR(36)  NOT NULL  FK → users.id
invitation_token VARCHAR(64)  NULL
token_expires_at DATETIME     NULL
status           ENUM('active','pending','rejected','suspended')  NOT NULL  DEFAULT 'pending'
created_at       TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
updated_at       TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
UNIQUE KEY (workspace_id, invited_email)
INDEX (invitation_token)
```

### `events` ← MODIFICADA
```sql
id               VARCHAR(36)   PK UUID
title            VARCHAR(200)  NOT NULL
description      TEXT          NULL
slug             VARCHAR(255)  NOT NULL UNIQUE
event_type       ENUM('wedding','birthday','corporate','graduation','baby_shower','anniversary')
status           ENUM('draft','published','cancelled','archived')  DEFAULT 'draft'
starts_at        DATETIME      NOT NULL
ends_at          DATETIME      NULL
time_zone        VARCHAR(100)  NOT NULL
location_name    VARCHAR(255)  NULL
location_address TEXT          NULL
contact_email    VARCHAR(255)  NULL      ← NUEVO: para flujo de claim
rsvp_enabled     BOOLEAN       DEFAULT TRUE
created_at       TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
updated_at       TIMESTAMP     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
workspace_id     VARCHAR(36)   NOT NULL  FK → workspaces.id  CASCADE DELETE  ← NUEVO (reemplaza owner_id)
created_by_id    VARCHAR(36)   NOT NULL  FK → users.id       CASCADE DELETE  ← sin cambio
updated_by_id    VARCHAR(36)   NULL      FK → users.id       CASCADE DELETE  ← sin cambio
INDEX (workspace_id)
INDEX (slug)
-- owner_id ELIMINADO
```

### `event_collaborators` ← NUEVA
```sql
id               VARCHAR(36)  PK UUID
event_id         VARCHAR(36)  NOT NULL  FK → events.id  CASCADE DELETE
user_id          VARCHAR(36)  NULL      FK → users.id   CASCADE DELETE
invited_email    VARCHAR(255) NOT NULL
role             ENUM('co_organizer','viewer','client')  NOT NULL
invited_by_id    VARCHAR(36)  NOT NULL  FK → users.id
invitation_token VARCHAR(64)  NULL
token_expires_at DATETIME     NULL
status           ENUM('active','pending','rejected')  NOT NULL  DEFAULT 'pending'
created_at       TIMESTAMP    DEFAULT CURRENT_TIMESTAMP
updated_at       TIMESTAMP    DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
UNIQUE KEY (event_id, invited_email)
INDEX (invitation_token)
```

### `invitation_groups`, `guests`, `rsvps`, `event_activity` — sin cambios estructurales

---

## Base de datos — migraciones

- [ ] Eliminar los 7 archivos existentes en `src/database/migrations/`
- [ ] Crear `0001-CreateUsersTable.ts` — igual a la actual
- [ ] Crear `0002-CreateAuthSessionsTable.ts` — igual a la actual
- [ ] Crear `0003-CreateWorkspacesTable.ts` — según schema `workspaces` arriba
- [ ] Crear `0004-CreateWorkspaceMembersTable.ts` — según schema `workspace_members` arriba
- [ ] Crear `0005-CreateEventsTable.ts` — según schema `events` modificado arriba
- [ ] Crear `0006-CreateEventCollaboratorsTable.ts` — según schema `event_collaborators` arriba
- [ ] Crear `0007-CreateInvitationGroupsTable.ts` — igual a la actual
- [ ] Crear `0008-CreateGuestsTable.ts` — igual a la actual
- [ ] Crear `0009-CreateRsvpsTable.ts` — igual a la actual
- [ ] Crear `0010-CreateEventActivityTable.ts` — igual a la actual

---

## Entidades de dominio

- [ ] Crear `src/domain/entities/workspace.entity.ts`
  - Campos: `id`, `name`, `type`, `slug`, `ownerId`, `contactEmail`, `logoUrl`, `createdAt`, `updatedAt`
  - Relaciones: `ManyToOne owner→UserEntity`, `OneToMany members→WorkspaceMemberEntity`, `OneToMany events→EventEntity`
- [ ] Crear `src/domain/entities/workspace-member.entity.ts`
  - Campos: `id`, `workspaceId`, `userId`, `invitedEmail`, `role`, `invitedById`, `invitationToken`, `tokenExpiresAt`, `status`, `createdAt`, `updatedAt`
  - Relaciones: `ManyToOne workspace→WorkspaceEntity`, `ManyToOne user→UserEntity (nullable)`, `ManyToOne invitedBy→UserEntity`
- [ ] Crear `src/domain/entities/event-collaborator.entity.ts`
  - Campos: `id`, `eventId`, `userId`, `invitedEmail`, `role`, `invitedById`, `invitationToken`, `tokenExpiresAt`, `status`, `createdAt`, `updatedAt`
  - Relaciones: `ManyToOne event→EventEntity`, `ManyToOne user→UserEntity (nullable)`, `ManyToOne invitedBy→UserEntity`
- [ ] Actualizar `src/domain/entities/event.entity.ts`
  - Eliminar `ownerId`, `owner` (campo y relación)
  - Agregar `workspaceId: string`, `workspace: WorkspaceEntity` (ManyToOne FK→workspaces)
  - Agregar `contactEmail: string | null`
- [ ] Actualizar `src/domain/entities/user.entity.ts`
  - Agregar relación `OneToMany workspaceMembers→WorkspaceMemberEntity`
- [ ] Crear enums en `src/domain/enums/`:
  - [ ] `workspace-type.enum.ts` — `PERSONAL = 'personal'`, `TEAM = 'team'`
  - [ ] `workspace-member-role.enum.ts` — `OWNER`, `ADMIN`, `ORGANIZER`, `VIEWER`, `CLIENT`
  - [ ] `workspace-member-status.enum.ts` — `ACTIVE`, `PENDING`, `REJECTED`, `SUSPENDED`
  - [ ] `event-collaborator-role.enum.ts` — `CO_ORGANIZER`, `VIEWER`, `CLIENT`
  - [ ] `event-collaborator-status.enum.ts` — `ACTIVE`, `PENDING`, `REJECTED`

---

## Servicios de autorización centralizados

### WorkspaceAccessService

- [ ] Crear `src/shared/security/services/workspace-access.service.ts`
- [ ] Crear enum `WorkspaceAction` en `src/shared/security/enums/workspace-action.enum.ts`
  ```typescript
  VIEW, MANAGE_MEMBERS, MANAGE_EVENTS, DELETE, UPDATE_SETTINGS
  ```
- [ ] Implementar `assertCan(userId: string, workspaceId: string, action: WorkspaceAction): Promise<void>`
  - Resuelve: owner del workspace → permite todo
  - Resuelve: miembro activo → permisos según rol
  - Lanza `ForbiddenException` si ninguno aplica
- [ ] Implementar `can(userId: string, workspaceId: string, action: WorkspaceAction): Promise<boolean>`
  - Misma lógica, retorna booleano en lugar de lanzar excepción

### EventAccessService

- [ ] Crear `src/shared/security/services/event-access.service.ts`
- [ ] Crear enum `EventAction` en `src/shared/security/enums/event-action.enum.ts`
  ```typescript
  VIEW, EDIT, PUBLISH, CANCEL, ARCHIVE, MANAGE_GUESTS,
  INVITE_COLLABORATOR, TRANSFER_OWNERSHIP
  ```
- [ ] Implementar jerarquía de resolución:
  1. `workspace.owner_id === userId` → PERMITIDO para todo
  2. Rol en `workspace_members` (activo) → permisos según rol
  3. Rol en `event_collaborators` (activo) → override granular
  4. Ninguno → `ForbiddenException`
- [ ] Implementar `assertCan(userId, eventId, action: EventAction): Promise<void>`
- [ ] Implementar `can(userId, eventId, action: EventAction): Promise<boolean>`
- [ ] Exportar servicios desde `src/shared/security/index.ts`

---

## Módulo Workspaces — base

- [ ] Crear estructura `src/workspaces/`
- [ ] Comando `CreateWorkspaceCommand` + `CreateWorkspaceHandler`
  - Recibe: `ownerId`, `name`, `type`, `slug` (generado automáticamente)
  - Crea workspace + workspace_member con `role = OWNER, status = ACTIVE` en transacción
- [ ] Query `FindWorkspaceQuery` + `FindWorkspaceHandler`
- [ ] `WorkspacesModule` — declarar providers, importar `TypeOrmModule.forFeature([WorkspaceEntity, WorkspaceMemberEntity])`
- [ ] Registrar `WorkspacesModule` en `AppModule`

---

## Módulo Auth — integración workspace personal

- [ ] En `RegisterHandler` (o donde se crea el usuario): al crear usuario, ejecutar `CreateWorkspaceCommand` en la misma transacción
  - `type = PERSONAL`
  - `name = user.fullName`
  - `slug` generado desde el email (sanitizado)
  - El usuario queda como `workspace_member` con `role = OWNER, status = ACTIVE`
- [ ] Actualizar `AccessTokenPayload` interface — agregar `workspaceId: string`
- [ ] Actualizar `AuthenticatedUser` interface — agregar `workspaceId: string`
- [ ] Al generar el JWT en login: incluir `workspaceId` del workspace personal del usuario

---

## Refactor de command handlers existentes

> Reemplazar el check `ownerId !== payload.ownerId` por llamada al `EventAccessService`.
> Inyectar `EventAccessService` en cada handler vía constructor.

- [ ] `CreateEventHandler` — recibir `workspaceId` del payload (viene del JWT), asignar `event.workspaceId`
- [ ] `UpdateEventHandler` — `beforeUpdate`: reemplazar check inline por `await this.eventAccessService.assertCan(payload.actorId, payload.id, EventAction.EDIT)`
- [ ] `PublishEventHandler` — `beforeUpdate`: reemplazar check inline por `assertCan(..., EventAction.PUBLISH)`
- [ ] `CancelEventHandler` — `beforeUpdate`: reemplazar check inline por `assertCan(..., EventAction.CANCEL)`
- [ ] `ArchiveEventHandler` — `beforeUpdate`: reemplazar check inline por `assertCan(..., EventAction.ARCHIVE)`

---

## Refactor de queries existentes

- [ ] `FindPaginatedEventsHandler`
  - Cambiar filtro `event.ownerId = :ownerId` → `event.workspaceId = :workspaceId`
  - El `workspaceId` llega del JWT via payload
- [ ] `FindOneEventHandler`
  - Agregar verificación de acceso: `await eventAccessService.assertCan(userId, event.id, EventAction.VIEW)` después de encontrar la entidad

---

## Seeders

- [ ] Actualizar seeder de usuarios: al crear cada usuario, crear su workspace personal
- [ ] Actualizar seeder de eventos: usar `workspaceId` en lugar de `ownerId`

---

## Verificación de Fase 0

- [ ] Las 10 migraciones corren sin errores (`npm run migration:run`)
- [ ] Los seeders populan la DB correctamente con workspaces y eventos vinculados
- [ ] Crear evento funciona igual que antes (desde el frontend o Postman)
- [ ] Editar, publicar, cancelar, archivar evento funcionan igual que antes
- [ ] Listar eventos devuelve los eventos del workspace correcto
- [ ] No existe ninguna referencia a `ownerId` en los command/query handlers
- [ ] `EventAccessService` tiene tests unitarios cubriendo las 4 reglas de resolución
