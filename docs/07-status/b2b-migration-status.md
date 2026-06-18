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

## Completado ✅ (actualización 2026-06-14)

### Frontend — Fase 2

Verificación cruzada código/docs confirmó que los siguientes items estaban implementados pero
mal documentados como pendientes:

- `WorkspaceClientDashboard` — implementado en `WorkspaceDashboard.tsx`; activado cuando `workspaceViewer.role === CLIENT`
- `canViewConfirmations` en sidebar — `WorkspaceCapabilitiesPolicy` y `navigation.ts` ya lo aplican
- "Gestionar invitados" oculto para `canEdit = false` — ya protegido con `{canEdit && ...}` en `EventDetail`
- Rol `CLIENT` en form de `EventCollaborators` — opciones ya incluyen `['co_organizer', 'viewer', 'client']`
- FAQ contextual en `EventDetail` — `useRegisterFaq(canEdit ? eventDetailFaq : eventDetailViewerFaq)` activo

Ver [estado frontend actualizado](../../../evently_frontend/docs/07-status/b2b-migration-status.md).

---

## Completado ✅ (actualización 2026-06-17)

Verificación cruzada código/docs confirmó que los siguientes items estaban implementados pero
documentados incorrectamente como pendientes:

- **Rate limiting en endpoints públicos** — `ThrottlerModule` registrado en `AppModule`; `@Throttle` aplicado por controller con límites custom: `GET /p/event/:token` (30/min), `GET /public/invite/:code` (20/min), `POST /public/invite/:code/rsvp` (10/min).
- **Validación de estado en `UpdateEventHandler`** — `beforeUpdate` lanza `UnprocessableEntityException` para `CANCELLED` y `ARCHIVED`; bloquea cambio de `type` en `PUBLISHED`. Edición de otros campos en `PUBLISHED` es intencional (permitida por spec).
- **Métricas RSVP en listado de eventos** — `EventListItemResponseDto` expone `confirmedCount` y `totalGuests`; `FindPaginatedEventsHandler` hace JOIN con `invitation_groups` y `guests` para calcularlos en batch.
- **Acciones masivas** — Handlers `BulkArchiveEventsHandler`, `BulkDeleteEventsHandler` y `BulkDeleteInvitationGroupsHandler` implementados con controllers en `POST /events/bulk-archive`, `DELETE /events/bulk` y `DELETE /events/:eventId/invitation-groups/bulk`.

---

## Pendiente 📋

### Fase 3 — Herramientas profesionales

- **WorkspaceReports — exportación CSV** ⚠️ parcial: endpoint `GET /workspaces/:id/reports` de métricas implementado; falta endpoint de exportación (`GET /workspaces/:id/reports/export?format=csv`)
- **Workspace branding avanzado** — logo personalizado y colores de marca (bloqueado por decisión de file storage)
- **RBAC dinámico granular** — tablas `role_permissions` y roles custom por workspace (ver ADR-009, Señal 1; solo aplica cuando llegue primer cliente B2B)
- **Notificaciones automáticas por transición de estado de evento** — no existen domain events de estado (`EventPublished`, `EventCancelled`) ni listeners que disparen emails
- **Historial de cambios de estado** — no existe tabla `event_status_history`, ni entidad `EventStatusHistoryEntity`, ni handler que persista transiciones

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
