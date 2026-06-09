# Estado de Migración B2B — Evently Backend

Fuente única de verdad del estado de la evolución del producto de B2C a B2B (modelo Workspace).
Para el detalle técnico de cada fase ver [08-refactoring/](../08-refactoring/README.md).

---

## Completado ✅

### Fase 0 — Fundación del modelo Workspace

- Entidades nuevas: `WorkspaceEntity`, `WorkspaceMemberEntity`, `EventCollaboratorEntity`
- `EventEntity.owner_id` eliminado y reemplazado por `workspace_id`
- `WorkspaceAccessService` — autorización a nivel workspace (jerarquía de roles)
- `EventAccessService` — autorización a nivel evento con override granular por colaborador
- `RegisterUserHandler` — crea usuario + workspace personal + workspace_member en una transacción
- Seeders actualizados: tres perfiles (Ana B2B owner, Carlos B2B organizer, José B2C puro)

### Fase 1 — Colaboración B2C (backend completo)

- Infraestructura de notificaciones transaccionales (`NotificationsModule`, provider Resend + mock)
- Módulo `event-collaborators`: invitar, aceptar, rechazar, remover colaboradores de un evento
- Transferencia de ownership de eventos (`TransferEventOwnershipHandler`)
- Flujo de claim de evento por email (`RequestEventClaimHandler`, `VerifyEventClaimHandler`)
- Domain events y listeners: `OwnershipTransferredDomainEvent`, `EventClaimedDomainEvent`

### Fase 2 — Team Workspace (backend completo)

- `POST /workspaces` — crear workspace de equipo (tipo TEAM fijo)
- `PATCH /workspaces/:id` — actualizar nombre y contactEmail
- `DELETE /workspaces/:id` — eliminar workspace (solo owner); reasigna eventos al workspace personal
- `GET /workspaces/mine` — lista workspaces del usuario con `capabilities` calculadas
- `GET /workspaces/:id` — detalle del workspace con `viewer: { role, capabilities }`
- `POST /workspaces/:id/switch` — cambio de workspace activo; emite nuevos JWT
- `GET /workspaces/:id/members` — listado de miembros activos e invitaciones pendientes
- `POST /workspaces/:id/members/invite` — invitar miembro por email con rol
- `PATCH /workspaces/:id/members/:memberId/role` — actualizar rol de miembro
- `DELETE /workspaces/:id/members/:memberId` — remover miembro o cancelar invitación pendiente
- `GET /workspaces/:id/dashboard` — resumen ejecutivo: conteo de eventos, próximos eventos, RSVPs
- `WorkspaceCapabilitiesPolicy` — capabilities por rol, short-circuit para workspace personal
- RBAC estático completo: `EventPermissionPolicy`, `WorkspacePermissionPolicy` con matrices `Record<Role, Action[]>`

---

## En progreso 🔄

### Frontend — Fase 2 (parcial)

El backend de Fase 2 está completo. El frontend tiene implementadas las pantallas principales pero
algunos flujos avanzados siguen pendientes. Ver [estado frontend](../../../evently_frontend/docs/07-status/b2b-migration-status.md).

---

## Pendiente 📋

### Fase 3 — Herramientas profesionales

- Reportes exportables del workspace (CSV/PDF de invitados y RSVPs)
- Workspace branding avanzado (logo personalizado, colores de marca)
- Dashboard de roles y permisos granulares (RBAC dinámico — ver ADR-009, Señal 1)
- Notificaciones automáticas por transición de estado del evento
- Bulk actions (acciones masivas sobre grupos de invitados o eventos)
- Historial de cambios de estado por evento (`event_status_history`)

### Flujos pendientes de implementación

- Portal de cliente completo: acceso dedicado del cliente a sus eventos vía rol `CLIENT`
- Acciones masivas con control de permisos por rol de workspace

---

## Rediseñado respecto al plan original ⚠️

| Feature original | Cómo quedó |
|---|---|
| `GET /events/:id/dashboard` como endpoint dedicado | Descartado. El 80% del valor lo cubre `GET /workspaces/:id/dashboard` + detalle de evento. Si se construye algo, será una card en EventDetail sin ruta nueva. |
| Filtrado por `ownerId` en todos los módulos | Reemplazado por `workspace_id` del JWT. El ownership pasó del usuario al workspace. |
| `organization_id` nullable en users/events (ADR-003) | Reemplazado por modelo Workspace (ADR-005). Ver [ADR-003 archivado](../02-architecture/adr/archived/ADR-003-b2c-to-b2b-product-evolution.md). |

---

## Referencias

- [ADR-005 — Decisión del modelo Workspace](../02-architecture/adr/ADR-005-workspace-model-b2c-b2b-refactor.md)
- [ADR-009 — Modelo de permisos RBAC](../02-architecture/adr/ADR-009-rbac-permission-model.md)
- [Workspace Model — flujos y conceptos](../03-domain/workspace-model.md)
- [Workspace Module](../04-modules/workspace-module.md)
- [Plan de refactorización — índice de fases](../08-refactoring/README.md)
- [Estado de implementación técnica](./implementation-status.md)
