# Fase 0 — Fundación del modelo

> **Objetivo:** Migrar el modelo de datos y centralizar la autorización sin cambiar ningún
> comportamiento visible para el usuario. Al terminar, el producto funciona exactamente igual
> que hoy pero sobre la arquitectura correcta.
>
> **Estimación:** 6–8 días
> **Prerequisito:** ninguno
> **Estado:** `[x] Completada (código)`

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

- [x] Migraciones reescritas (12 archivos numerados 001–012, incluyendo `workspace_invitations` y `event_collaborator_invitations`)
  - Todas usan `workspace_id` (no `owner_id`)
  - Estructura final difiere ligeramente del plan original (12 migraciones en lugar de 10)

---

## Entidades de dominio

- [x] Crear `src/domain/entities/workspace.entity.ts`
  - Campos: `id`, `name`, `type`, `slug`, `ownerId`, `contactEmail`, `logoUrl`, `createdAt`, `updatedAt`
  - Relaciones: `owner→UserEntity`, `members→WorkspaceMemberEntity`, `events→EventEntity`
- [x] Crear `src/domain/entities/workspace-member.entity.ts`
  - Campos: `id`, `workspaceId`, `userId`, `role`, `invitationId`, `createdAt`, `updatedAt`, `deletedAt`
  - Sin campo `status` — usa soft-delete (`deletedAt`) en lugar de enum de estado
- [x] Crear `src/domain/entities/event-collaborator.entity.ts`
- [x] Actualizar `src/domain/entities/event.entity.ts`
  - Sin `ownerId`; tiene `workspaceId`, `workspace`, `contactEmail`
- [x] Actualizar `src/domain/entities/user.entity.ts`
  - Relación `OneToMany workspaceMemberships→WorkspaceMemberEntity`
- [x] Crear enums en `src/domain/enums/`:
  - [x] `workspace-type.enum.ts`
  - [x] `workspace-member-role.enum.ts`
  - [x] `event-collaborator-role.enum.ts`
  - > `workspace-member-status.enum.ts` y `event-collaborator-status.enum.ts` no se crearon — el diseño adoptado usa soft-delete en lugar de enum de estado

---

## Servicios de autorización centralizados

### WorkspaceAccessService

- [x] Crear `src/shared/security/services/workspace-access.service.ts`
- [x] Crear enum `WorkspaceAction` en `src/shared/security/enums/workspace-action.enum.ts`
  ```typescript
  VIEW, MANAGE_MEMBERS, MANAGE_EVENTS, DELETE, UPDATE_SETTINGS
  ```
- [x] Implementar `assertOwnership(userId, workspaceOwnerId, action)` — versión Fase 0 B2C (comparación directa de IDs)
  > `assertCan()` con jerarquía multi-rol queda para Fase 1 (workspace_members)
- [ ] Implementar `can(userId: string, workspaceId: string, action: WorkspaceAction): Promise<boolean>` — Fase 1

### EventAccessService

- [x] Crear `src/shared/security/services/event-access.service.ts`
- [x] Crear enum `EventAction` en `src/shared/security/enums/event-action.enum.ts`
  ```typescript
  VIEW, EDIT, PUBLISH, CANCEL, ARCHIVE, MANAGE_GUESTS,
  INVITE_COLLABORATOR, TRANSFER_OWNERSHIP
  ```
- [x] Implementar `assertOwnership(userWorkspaceId, eventWorkspaceId, action)` — versión Fase 0 B2C
  > Jerarquía completa (workspace_members + event_collaborators) queda para Fase 1
- [ ] Implementar `assertCan(userId, eventId, action: EventAction): Promise<void>` — Fase 1
- [ ] Implementar `can(userId, eventId, action: EventAction): Promise<boolean>` — Fase 1
- [x] Exportar servicios desde `src/shared/security/index.ts`

---

## Módulo Workspaces — base

- [x] Crear estructura `src/workspaces/`
- [x] Comando `CreateWorkspaceCommand` + `CreateWorkspaceHandler`
  - Recibe: `ownerId`, `name`, `type`, `slug` (generado automáticamente)
  - Crea workspace + workspace_member con `role = OWNER, status = ACTIVE` en transacción
- [x] Query `FindWorkspaceQuery` + `FindWorkspaceHandler`
- [x] `WorkspacesModule` — declarar providers, importar `TypeOrmModule.forFeature([WorkspaceEntity, WorkspaceMemberEntity])`
- [x] Registrar `WorkspacesModule` en `AppModule`

---

## Módulo Auth — integración workspace personal

- [x] En `RegisterHandler`: al crear usuario, crear workspace personal + workspace_member en la misma transacción
  - `type = PERSONAL`
  - `name = user.fullName`
  - `slug` generado desde `fullName` (kebab-case + sufijo aleatorio de 4 chars)
  - El usuario queda como `workspace_member` con `role = OWNER, status = ACTIVE`
- [x] Actualizar `AccessTokenPayload` interface — tiene `workspaceId: string`
- [x] Actualizar `AuthenticatedUser` interface — tiene `workspaceId: string`
- [x] Al generar el JWT en login: incluye `workspaceId` (LoginHandler y RefreshTokenHandler)

---

## Refactor de command handlers existentes

> Reemplazar el check inline de ownership por llamada al `EventAccessService`.
> Inyectar `EventAccessService` en cada handler vía constructor.

- [x] `CreateEventHandler` — recibe `workspaceId` del payload (viene del JWT), asigna `event.workspaceId`
- [x] `UpdateEventHandler` — `beforeUpdate`: usa `eventAccessService.assertOwnership(..., EventAction.EDIT)`
- [x] `PublishEventHandler` — `beforeUpdate`: usa `eventAccessService.assertOwnership(..., EventAction.PUBLISH)`
- [x] `CancelEventHandler` — `beforeUpdate`: usa `eventAccessService.assertOwnership(..., EventAction.CANCEL)`
- [x] `ArchiveEventHandler` — `beforeUpdate`: usa `eventAccessService.assertOwnership(..., EventAction.ARCHIVE)`

---

## Refactor de queries existentes

- [x] `FindPaginatedEventsHandler` — filtra por `event.workspaceId = :workspaceId` (no ownerId)
- [x] `FindOneEventController` — usa `eventAccessService.assertOwnership(..., EventAction.VIEW)` tras encontrar el evento

---

## Seeders

- [x] `WorkspaceSeeder` — crea workspace personal para Ana, Carlos y José + workspace team "Eventos Élite"
- [x] `WorkspaceMemberSeeder` — crea membresías (owner/organizer) para todos los workspaces
- [x] `EventSeeder` — usa `workspaceId` en todos los eventos (no `ownerId`)

---

## Verificación de Fase 0

- [ ] Las 10 migraciones corren sin errores (`npm run migration:run`)
- [ ] Los seeders populan la DB correctamente con workspaces y eventos vinculados
- [ ] Crear evento funciona igual que antes (desde el frontend o Postman)
- [ ] Editar, publicar, cancelar, archivar evento funcionan igual que antes
- [ ] Listar eventos devuelve los eventos del workspace correcto
- [ ] No existe ninguna referencia a `ownerId` en los command/query handlers
- [ ] `EventAccessService` tiene tests unitarios cubriendo las 4 reglas de resolución
