# Changelog

Todos los cambios notables del proyecto se documentarán en este archivo.

El formato está basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/),
y este proyecto adhiere a [Versionado Semántico](https://semver.org/lang/es/).

## [7.2.2] - 2026-06-17

Sincronización de documentación de estado: ítems implementados movidos de pendiente a completado tras verificación cruzada con el código.

### Documentación

- **`docs/07-status/b2b-migration-status.md`** — nueva sección "Completado 2026-06-17" que consolida cuatro ítems documentados incorrectamente como pendientes: rate limiting con `@Throttle` por endpoint público, validación de estado en `UpdateEventHandler` (CANCELLED/ARCHIVED bloqueados, `type` bloqueado en PUBLISHED), métricas RSVP (`confirmedCount`/`totalGuests`) en `EventListItemResponseDto` y `FindPaginatedEventsHandler`, y acciones masivas (`BulkArchiveEventsHandler`, `BulkDeleteEventsHandler`, `BulkDeleteInvitationGroupsHandler`). Sección "Pendiente" reducida a lo que realmente no existe: exportación CSV de reportes, notificaciones por transición de estado, historial de estado (`event_status_history`), RBAC dinámico y branding personalizado.
- **`docs/07-status/pending-implementation-plan.md`** — renombrado a "histórico"; agrega referencia a `b2b-migration-status.md` como fuente de verdad actual.

---

## [7.2.1] - 2026-06-11

Documentación del campo `isAttending` y distinción semántica entre RSVP de grupo y asistencia individual.

### Documentación

- **`docs/03-domain/guest-management-domain.md`** — agrega `isAttending` a los campos relevantes de `Guest`; añade sección "Distinción entre RSVP del grupo e isAttending del invitado" que fija la diferencia conceptual entre `Rsvp.status` (respuesta del grupo al RSVP público) e `isAttending` (asistencia individual registrada por el organizador); elimina "decisiones individuales por invitado" de Extensibilidad esperada (ya implementado).
- **`docs/04-modules/invitations-module.md`** — agrega el flujo funcional de `confirm-guest-attendance`; agrega reglas de negocio 22 y 23 sobre la independencia de `isAttending` respecto del `rsvp.status` del grupo.

---

## [7.2.0] - 2026-06-09

Estrategia de remoción de miembros con eventos en el workspace.

### Agregado

- **`RemoveWorkspaceMemberStrategy`** (`domain/enums/remove-workspace-member-strategy.enum.ts`) — enum con dos valores: `keep_as_is` (los eventos del miembro permanecen sin cambios) y `reassign_to_owner` (los eventos del miembro se reasignan al owner del workspace).
- **`strategy` en `DELETE /workspaces/:id/members/:memberId`** — body opcional (`RemoveWorkspaceMemberRequestDto.strategy`). Default `keep_as_is` vía `@Transform`. Cuando `reassign_to_owner`, el handler actualiza `events.created_by_id = workspace.ownerId` para todos los eventos del miembro antes de hacer el soft-delete.

---

## [7.1.1] - 2026-06-08

Fix de deprecaciones en tsconfig y reorganización de documentación para alinear con evolución B2B.

### Fixed

- **`tsconfig.json`** — migra `module`/`moduleResolution` de `commonjs`/`node` (deprecados en TS 5.9) a `Node16`/`node16`; elimina `baseUrl` (deprecado en TS 5.x, ningún import absoluto `src/` en uso).

### Documentación

- Crea `docs/01-product/mvp-spec.md` — fuente canónica de la visión de producto y catálogo de tipos de evento.
- Crea `docs/07-status/b2b-migration-status.md` — estado único de la migración B2B (fases completadas, en progreso y pendientes).
- Archiva ADR-003 en `docs/02-architecture/adr/archived/` (supersedido por ADR-005); actualiza referencias en ADR-005, ADR-006, ADR-009.
- Actualiza `docs/04-modules/dashboard-module.md`: descripción de header y tabla de entidades usan `workspace_id` en lugar del obsoleto `ownerId`.
- Limpia `docs/03-domain/workspace-model.md`: elimina bloques "Estado actual" inline; doc ahora puramente conceptual; agrega nota sobre eliminación del rol `ADMIN`.
- Actualiza `docs/08-refactoring/README.md` con estados reales de fases (Fase 0–1 ✅, Fase 2 🔄 backend completo / frontend parcial, Fase 3 📋).
- Actualiza `docs/README.md`: añade Workspace Module, Dashboard Module y Public Module al índice; enlaza `b2b-migration-status.md` en la sección Estado.
- Corrige `README.md` raíz: versión actualizada a `7.1.1`; estado de módulos corregido (RSVP, Public, Workspaces, Activity Timeline — todos implementados).

---

## [7.1.0] - 2026-06-08

Filtro de rango de fechas en `GET /workspaces/:id/reports`.

### Agregado

- **`dateFrom?: string`** y **`dateTo?: string`** como query params opcionales en `GET /workspaces/:id/reports` — formato `YYYY-MM-DD`. Cuando se proporcionan, todas las métricas (totales de eventos, invitados, actividad mensual y estadísticas por organizador/colaborador) se calculan dentro del rango indicado.
- **`FindWorkspaceReportsQuery`** — expone `dateFrom?` y `dateTo?` en el constructor.
- **Helpers internos en `FindWorkspaceReportsHandler`** — `buildDateSql`, `buildDateParams` y `buildMonthRange` generan condiciones SQL y listas de meses dinámicamente según el rango recibido; sin rango retorna el comportamiento histórico previo.

---

## [7.0.0] - 2026-06-08

Unificación del filtrado temporal en `GET /events`: se elimina `period` y se usa exclusivamente `dateFrom`/`dateTo`.

### Breaking Changes

- **`period` eliminado de `GET /events`** — el parámetro `period: 'upcoming' | 'past'` fue removido del DTO, query y handler. Los clientes deben traducir los shortcuts temporales a `dateFrom`/`dateTo` antes de llamar al endpoint. El frontend (4.2.0+) hace esta traducción internamente.

### Cambiado

- **`FindPaginatedEventsRequestDto`** — elimina el campo `period`.
- **`FindPaginatedEventsFilters`** — elimina `period?: 'upcoming' | 'past'`.
- **`FindPaginatedEventsHandler`** — elimina el bloque `if period === 'upcoming' / 'past'`. El filtrado temporal se resuelve íntegramente por `dateFrom`/`dateTo`.

---

## [6.1.0] - 2026-06-08

Filtro de rango de fechas en `GET /events`.

### Agregado

- **`dateFrom?: string`** y **`dateTo?: string`** en `FindPaginatedEventsRequestDto` — formato `YYYY-MM-DD`, validado con `@IsDateString()`. Se interpretan como UTC 00:00:00 y UTC 23:59:59 respectivamente.
- **Filtro de rango** en `FindPaginatedEventsHandler` — aplica `event.startsAt >= dateFrom` y `event.startsAt <= dateTo` cuando los campos están presentes. Mutuamente excluyente con `period` en la UI, pero ambos son opcionales e independientes en el contrato HTTP.
- **`dateFrom` / `dateTo`** propagados desde `FindPaginatedEventsController` hacia `FindPaginatedEventsFilters`.

---

## [6.0.0] - 2026-06-08

Capacidades por evento, viewer unificado en respuestas de evento y workspace, auditoría en guests/invitation-groups y endurecimiento de autorización en RSVP, timeline y miembros de workspace.

### Breaking Changes

- **`GET /events/:id`** — el campo `viewerRole: EventViewerRole` fue reemplazado por `viewer: { role: EventViewerRole, capabilities: { canEdit, canInviteCollaborator, canDelete } }`. Los clientes deben leer `viewer.role` y `viewer.capabilities` en lugar del campo plano anterior.
- **`GET /workspaces/mine` / `GET /workspaces/:id`** — el campo `capabilities: WorkspaceCapabilitiesDto` fue reemplazado por `viewer: { role: WorkspaceMemberRole | null, capabilities: WorkspaceCapabilitiesDto }`. Los clientes deben leer `viewer.capabilities` y ahora también disponen de `viewer.role`.
- **`GET /workspaces/:id/reports`** — `OrganizerReportStat` y `CollaboratorStat` reemplazaron `eventCount` por tres métricas: `groupsCreated`, `guestsRegistered`, `guestsConfirmed`.
- **`GET /api/public/invite/:invitationCode`** — evento no publicado o con RSVP cerrado retorna ahora **410 Gone** en lugar de 404. Solo la ausencia del grupo retorna 404.

### Agregado

- **`EventCapabilitiesService`** y **`EventCapabilitiesPolicy`** — computan capacidades por evento (`canEdit`, `canInviteCollaborator`, `canDelete`) según rol del usuario: workspace owner, miembro del workspace o colaborador del evento.
- **`EventViewerResponseDto`** / **`WorkspaceViewerResponseDto`** — DTOs nuevos que envuelven `role` + `capabilities` en las respuestas de evento y workspace respectivamente.
- **`guestActivityByMonth: GuestMonthlyActivity[]`** en `GET /workspaces/:id/reports` — array de 12 meses con `registered` y `confirmed` de invitados por mes (siempre 12 elementos con ceros en meses sin actividad).
- **Columnas de auditoría** en `invitation_groups` (`created_by_id`, `archived_by_id`) y `guests` (`created_by_id`, `removed_by_id`) con FK a `users`. Migraciones actualizadas.
- **`AddGuestHandler`** popula `createdById` con el `actorUserId` del comando.
- **Protección admin-a-admin** en `DELETE /workspaces/:id/members/:memberId` — un administrador no puede remover a otro administrador.
- **Autorización en `GET /workspaces/:id/members`** — el handler valida acceso vía `WorkspaceAccessService` antes de retornar la lista.

### Cambiado

- **`GET /api/rsvp/overview`** — ahora incluye eventos donde el usuario es colaborador (`event_collaborators`) además de los de su workspace activo. La query cambió de filtro simple por `workspace_id` a un OR con EXISTS.
- **`GET /api/rsvp/overview/:eventId`** y **`GET /api/events/:id/timeline`** — reemplazaron la validación manual de ownership por `EventAccessService.authorize()`, habilitando el acceso a co-organizadores.
- **`WorkspaceCapabilitiesService.forUser()`** renombrado a **`viewerForUser()`** y ahora retorna `{ role, capabilities }` en lugar de solo `capabilities`.

---

## [5.14.0] - 2026-06-07

Workspace reports: agrega `collaboratorStats` al response de `GET /workspaces/:id/reports`.

### Agregado

- **`CollaboratorStat`** (`find-workspace-reports.result.ts`) — interfaz con `userId`, `fullName`, `eventCount`, `confirmationRate`. Representa personas invitadas a eventos del workspace que no son miembros del equipo.
- **`collaboratorStats: CollaboratorStat[]`** en `WorkspaceReportsResult` — lista ordenada por `eventCount DESC`.
- **Query de colaboradores sin membresía** en `FindWorkspaceReportsHandler` — 6ta query en el `Promise.all`. Usa `NOT EXISTS` (no `NOT IN`) para filtrar correctamente usuarios con `user_id IS NULL` en `workspace_members`. Calcula tasa de confirmación promedio sobre sus eventos con RSVP habilitado.

---

## [5.13.0] - 2026-06-07

Workspace reports: nuevo endpoint con métricas históricas, actividad mensual, tasa de confirmación y estadísticas por organizador.

### Agregado

- **`GET /api/workspaces/:id/reports`** — retorna `WorkspaceReportsResult`. Acceso restringido a owner y admin (`WorkspaceAction.MANAGE_MEMBERS`). Ejecuta 5 queries en paralelo.
- **`GetWorkspaceReportsController`** (`workspaces/http/controllers/get-workspace-reports.controller.ts`)
- **`FindWorkspaceReportsQuery`** / **`FindWorkspaceReportsHandler`** (`workspaces/queries/find-workspace-reports/`)
- **`WorkspaceReportsResult`** con cuatro secciones:
  - `usageMetrics` — total de eventos histórico, total de invitados únicos, tipo de evento más frecuente con su conteo
  - `activityByMonth` — array de 12 meses con `created` y `completed` por mes; meses sin actividad se rellenan con ceros
  - `confirmationRate` — tasa global + tasa del mes calendario anterior + delta entre ambas
  - `organizerStats` — misma lógica que el dashboard (`created_by_id OR event_collaborators`) pero incluye eventos archivados para cobertura histórica completa; ordenado por `event_count DESC`

---

## [5.12.0] - 2026-06-07

Workspace dashboard: estadísticas de miembros del equipo y tasa de confirmación promedio por organizador.

### Agregado

- **`memberStats`** en `WorkspaceDashboardResult` — campos `total`, `active` y `pending` calculados desde `workspace_members`. Permite al frontend mostrar el estado actual del equipo sin un segundo request.
- **`confirmationRate: number | null`** en `OrganizerEventCount` — promedio de tasa de confirmación RSVP a través de todos los eventos donde el organizador es colaborador y el evento tiene RSVP habilitado. `null` si ninguno de sus eventos tiene RSVP o invitados.
- **`WorkspaceMemberStats`** — interfaz en `find-workspace-dashboard.result.ts`.

### Cambiado

- **`FindWorkspaceDashboardHandler`** — agrega un query paralelo para member stats y extiende el query de organizadores con `AVG` de tasa de confirmación usando un subquery de totales de invitados por evento (`invitation_groups` → `guests`).

---

## [5.11.0] - 2026-06-07

Workspaces: endpoint de consulta de workspace por ID. Notifications: módulo de email transaccional con estrategia de provider por entorno (SMTP/Resend/Mock) y listeners de dominio.

### Agregado

- **`GET /api/workspaces/:id`** — retorna los datos completos de un workspace, incluyendo `capabilities` calculadas para el usuario autenticado. Solo el owner del workspace puede acceder; cualquier otro usuario recibe 403 vía `WorkspaceAccessService.requireOwner`. Retorna `WorkspaceResponseDto` en envelope estándar 200.
- **`GetWorkspaceController`** (`workspaces/http/controllers/get-workspace.controller.ts`) — controlador HTTP que despacha `FindOneWorkspaceQuery` y aplica el guard de acceso.
- **`FindOneWorkspaceQuery`** / **`FindOneWorkspaceHandler`** (`workspaces/queries/find-one-workspace/`) — query y handler CQRS; extiende `FindOneEntityHandler<WorkspaceEntity>`.
- **`WorkspaceResponseDto`** — expone `id`, `name`, `type`, `slug`, `ownerId`, `contactEmail`, `logoUrl`, `createdAt`, `updatedAt` y el objeto anidado `capabilities: WorkspaceCapabilitiesDto` (`canManageMembers`, `canManageBilling`, `canManageRoles`, `canInviteGuests`).
- **`NotificationsModule`** (`notifications/`) — módulo global con estrategia de provider seleccionada por `NODE_ENV`: `SmtpEmailProvider` en `local` (Mailpit vía nodemailer), `MockEmailProvider` en `test` (en memoria, para specs), `ResendEmailProvider` en el resto (staging/producción).
- **`SmtpEmailProvider`** — usa nodemailer; lee `SMTP_HOST` (default `localhost`), `SMTP_PORT` (default `1025`) y `EMAIL_FROM_ADDRESS`. Compatible con Mailpit para desarrollo local. Registra `messageId` por envío.
- **`ResendEmailProvider`** — usa el SDK oficial de Resend; requiere `RESEND_API_KEY` y `EMAIL_FROM_ADDRESS`. Propaga errores del SDK como `Error` estándar.
- **`MockEmailProvider`** — acumula `EmailPayload[]` en `sentEmails` para aserciones en tests; loguea en `DEBUG` sin enviar.
- **`EmailService`** — delega a `IEmailProvider` inyectado vía token `EMAIL_PROVIDER`. Punto de extensión si se agregan canales adicionales.
- **`NotificationsService`** — servicio de dominio con métodos específicos: `sendEmail` (genérico), `sendEventClaimVerificationCode`, `sendEventClaimedPreviousOwner`, `sendEventOwnershipTransferred`, `sendWorkspaceMemberInvitation`, `sendEventCollaboratorInvitation`. Lee `FRONTEND_URL` para construir links en los emails.
- **Listeners de notificaciones** — reaccionan a domain events y delegan a `NotificationsService`:
  - `WorkspaceMemberInvitedNotificationListener` — `WorkspaceMemberInvitedNotificationEvent` → `sendWorkspaceMemberInvitation`
  - `CollaboratorInvitedNotificationListener` — `CollaboratorInvitedNotificationEvent` → `sendEventCollaboratorInvitation`
  - `EventClaimCodeRequestedNotificationListener` — `EventClaimCodeRequestedNotificationEvent` → `sendEventClaimVerificationCode`
  - `OwnershipTransferredNotificationListener` — `OwnershipTransferredDomainEvent` → `sendEventOwnershipTransferred`
  - `EventClaimedPreviousOwnerNotificationListener` — `EventClaimedDomainEvent` → `sendEventClaimedPreviousOwner`

---

## [5.10.0] - 2026-06-05

Auth: endpoint de edición de perfil de usuario.

### Agregado

- **`PATCH /api/auth/profile`** — actualiza `firstName` y `lastName` del usuario autenticado; computa `fullName = firstName + ' ' + lastName` automáticamente; retorna `UserResponseDto` actualizado (200 envelope). Solo afecta al propio usuario del token.
- **`UpdateProfileCommand`** / **`UpdateProfileHandler`** (`auth/commands/update-profile/`) — command y handler CQRS; extiende `UpdateEntityHandler<UserEntity>`; lanza `NotFoundException` si el usuario no existe.
- **`UpdateProfileController`** (`auth/http/controllers/update-profile.controller.ts`) — controlador HTTP que despacha el command.
- **`UpdateProfileRequestDto`** — DTO de request con `firstName` y `lastName` (`@IsNotEmpty`, `@IsString`, `@MaxLength(100)`).

---

## [5.9.0] - 2026-06-05

Events: endpoint de eliminación permanente de eventos en borrador con cascada completa.

### Agregado

- **`DELETE /api/events/:id`** — elimina permanentemente un evento. Solo el owner del workspace puede hacerlo (`EventAction.DELETE`) y únicamente cuando el evento está en estado `DRAFT`. La eliminación es en cascada sobre todos los registros dependientes: grupos de invitación, invitados, RSVPs, actividades, colaboradores, invitaciones a colaboradores, share links y claim requests. Retorna 204 sin body.
- **`DeleteEventCommand`** / **`DeleteEventHandler`** (`events/commands/delete-event/`) — command y handler CQRS. Verifica existencia del evento, autorización (solo owner), estado DRAFT, y ejecuta hard delete con cascada vía TypeORM.
- **`DeleteEventController`** (`events/http/controllers/delete-event.controller.ts`) — controlador HTTP que despacha el command.
- **`EventAction.DELETE`** — nueva acción en el enum de permisos de evento; el `EventPermissionPolicy` la incluye automáticamente para OWNER vía `Object.values(EventAction)`.

---

## [5.8.1] - 2026-06-05

### Corregido

- **`SubmitPublicRsvpHandler`** — faltaba `leftJoinAndSelect('event.workspace', 'workspace')` en la query del handler de confirmación pública. El mapper `toPublicInviteResult` accede a `group.event.workspace.name` y `group.event.workspace.logoUrl` para construir la respuesta; sin el join la relación llegaba `undefined` y lanzaba un `TypeError` no capturado → HTTP 500. Fix: alinear la query del submit con la del `GetPublicInviteHandler`, que sí cargaba la relación.

---

## [5.8.0] - 2026-06-04

Events: endpoint de transferencia de workspace con revocación automática de colaboradores no miembros; páginas públicas enriquecidas con identidad del workspace organizador.

### Agregado

- **`POST /events/:id/move`** — mueve un evento a otro workspace del actor autenticado. Solo el propietario del evento puede ejecutarlo (`EventAction.MOVE_WORKSPACE`). Valida que el evento no esté archivado, que el workspace destino sea diferente al actual, que exista y que el actor sea miembro activo de él. Como efecto colateral, revoca (soft-delete) todos los colaboradores del evento que no sean miembros activos del workspace destino. Retorna 204 sin body.
- **`MoveEventToWorkspaceCommand`** / **`MoveEventToWorkspaceHandler`** (`events/commands/move-event-to-workspace/`) — command y handler CQRS. Inyecta `DataSource` para operaciones SQL directas sobre colaboradores y workspace_id.
- **`MoveEventToWorkspaceController`** (`events/http/controllers/move-event-to-workspace.controller.ts`) — controlador HTTP que despacha el command.
- **`MoveEventToWorkspaceRequestDto`** — DTO de request con campo `targetWorkspaceId: UUID` (`@IsNotEmpty`, `@IsUUID`).

### Cambiado

- **`GET /api/public/invite/:invitationCode`** — respuesta extendida: el objeto `event` incluye ahora `workspaceName: string` y `workspaceLogoUrl: string | null` para mostrar la identidad del organizador en la página pública de invitación.
- **`GET /invitations/event/:token`** — respuesta extendida: el objeto `event` incluye ahora `workspace: { name: string }` para mostrar el organizador en la página de aceptación de invitación a colaborador.
- **`GetPublicInviteHandler`** — query builder extendido con `leftJoinAndSelect('event.workspace', 'workspace')`.
- **`PublicInviteMapper`** — mapea `workspaceName` y `workspaceLogoUrl` desde `event.workspace`.
- **`FindInvitationByTokenHandler`** — relación `event` extendida a `{ workspace: true }`.
- **`InvitationPreviewResponseDto`** — clase interna `InvitationPreviewEventDto` extendida con `workspace: InvitationPreviewWorkspaceDto` (`@Expose()` + `@Type()`).

---

## [5.7.0] - 2026-06-03

Workspaces: endpoint de dashboard de equipo extendido con estadísticas agregadas y datos por evento para habilitar KPIs visuales, alertas y distribución de invitados.

### Agregado

- **`WorkspaceDashboardStats`** — nueva interfaz con campos: `totalEvents`, `upcomingEvents`, `totalGuests`, `confirmedGuests`, `declinedGuests`, `pendingGuests`, `confirmationRate`, `confirmedThisMonth`. Calculada en el handler a partir de los eventos del workspace.
- **`WorkspaceDashboardEventItem`** — nueva interfaz con datos por evento: `type`, RSVP counts (`confirmedGuests`, `declinedGuests`, `pendingGuests`, `confirmationRate`), desglose etario (`seniorsCount`, `adultsCount`, `teensCount`, `childrenCount`) y `confirmedOpenCompanions`.

### Cambiado

- **`GET /workspaces/:id/dashboard`** — respuesta extendida con dos nuevos campos en `WorkspaceDashboardResult`:
  - `stats: WorkspaceDashboardStats` — agregados del workspace (tasa de confirmación, invitados totales/confirmados/pendientes/declinados, confirmados este mes).
  - `events: WorkspaceDashboardEventItem[]` — lista de eventos activos (excluye archivados) con conteos de invitados y desglose etario, equivalente al scope del workspace.
- **`FindWorkspaceDashboardHandler`** — `Promise.all` extendido con dos queries adicionales: join `events → invitation_groups → guests` para conteos por `is_attending` y `age_group`; query de `rsvps.confirmed_at >= startOfMonth` para `confirmedThisMonth`.

---

## [5.6.0] - 2026-06-02

Events: link de seguimiento compartible con el cliente — generación con mensaje opcional y endpoint público de consulta del estado del evento.

### Agregado

- **`POST /api/events/:id/share-link`** — genera o regenera el link de seguimiento del evento. Solo accesible por owner o co_organizer. Acepta cuerpo opcional `{ organizerMessage?: string | null }` (max 500 chars) que se persiste en el token generado. Retorna `{ token, url }`.
- **`GET /p/event/:token`** (público, sin autenticación) — consulta el estado de un evento por token de seguimiento. Retorna: título, fechas, venue, estado, `confirmedRsvpCount`, `pendingGroupCount` (grupos sin respuesta), `declinedGroupCount` (grupos que declinaron), `workspaceName`, `workspaceLogoUrl` y `organizerMessage`. Token inválido o revocado → 404.
- **`organizer_message TEXT NULL`** en tabla `event_share_links` (migración `1750000000014`). El campo se persiste al crear/regenerar el token y es inmutable hasta la próxima regeneración.
- **`EventShareLinkEntity`** — campo `organizerMessage: string | null` mapeado a `organizer_message`.

### Cambiado

- **`GenerateEventShareLinkCommand`** — acepta `organizerMessage?: string | null` en el payload; el handler lo incluye en el insert del token.
- **`FindEventByShareTokenHandler`** — query extendida: join con workspace para `workspaceName`/`workspaceLogoUrl`; conteo de grupos pendientes y declinados mediante `COUNT(CASE WHEN rsvp.status = ?)`.
- **Renaming interno**: artefactos `*ClientPortal*` / `*portal-token*` renombrados a `*EventShareLink*` / `*share-token*`. Sin cambio de rutas HTTP.

### Eliminado

- **`organizerMessage`** removido de `UpdateEventRequestDto` y `UpdateEventCommand` — el campo no pertenece al flujo de edición del evento; su ciclo de vida está ligado al token de seguimiento.

---

## [5.5.0] - 2026-06-02

Workspaces: endpoint de eliminación de workspace de equipo con reasignación de eventos al workspace personal del owner.

### Agregado

- **`DELETE /workspaces/:id`** — elimina un workspace de equipo. Solo el owner puede ejecutarlo (`WorkspaceAction.DELETE`). Antes de eliminar, reasigna todos los eventos del workspace al workspace personal del owner para evitar huérfanos. Los miembros e invitaciones pendientes se eliminan por cascade. Retorna 204 sin body.
- **`DeleteWorkspaceCommand`** / **`DeleteWorkspaceHandler`** (`workspaces/commands/delete-workspace/`) — command y handler CQRS. El handler valida que el workspace exista, que no sea personal, autoriza al actor, busca el workspace personal del owner, ejecuta el `UPDATE` de eventos y luego el `DELETE`.
- **`DeleteWorkspaceController`** (`workspaces/http/controllers/delete-workspace.controller.ts`) — controlador HTTP que despacha el command.

### Cambiado

- **`WorkspacesModule`** — registra `EventEntity` en `TypeOrmModule.forFeature` (necesario para que `DeleteWorkspaceHandler` pueda inyectar `Repository<EventEntity>`), agrega `DeleteWorkspaceHandler` a `CommandHandlers` y `DeleteWorkspaceController` a `HttpControllers`.

---

## [5.4.0] - 2026-06-01

Workspaces: endpoints HTTP propios y capabilities por usuario en `GET /workspaces/mine`.

### Agregado

- **`GET /workspaces/mine`** — endpoint autenticado que retorna todos los workspaces del usuario. Cada workspace incluye ahora el campo `capabilities` con los permisos efectivos del usuario autenticado en ese workspace (`canManageMembers`, `canManageBilling`, `canManageRoles`, `canInviteGuests`).
- **`WorkspaceCapabilitiesPolicy`** (`shared/security/policies/workspace-capabilities.policy.ts`) — policy estática que deriva `WorkspaceCapabilities` a partir del `WorkspaceMemberRole`. Reutiliza `WorkspacePermissionPolicy` para acciones existentes; owner-only para billing y roles.
- **`WorkspaceCapabilitiesService`** (`workspaces/services/workspace-capabilities.service.ts`) — servicio inyectable que calcula `WorkspaceCapabilities` por usuario. Short-circuit para workspaces personales (`type === PERSONAL` → `NO_CAPABILITIES`).
- **`WorkspaceCapabilitiesDto`** — DTO de respuesta HTTP con `@Expose()` en los cuatro campos de capabilities.

### Cambiado

- **`FindMyWorkspacesHandler`** — restaurado al patrón base `FindManyEntityHandler`; carga la relación `members: true` mediante `buildDefaultRelations()` para que el controlador pueda calcular capabilities sin una segunda consulta.
- **`WorkspaceResponseDto`** — campo `capabilities: WorkspaceCapabilitiesDto` agregado con `@Expose()` y `@Type(() => WorkspaceCapabilitiesDto)`.
- **`GetMyWorkspacesController`** — inyecta `WorkspaceCapabilitiesService`; enriquece cada workspace antes de serializar, preservando `excludeExtraneousValues` del `ResourceSerializer`.

### Documentación

- **`implementation-status.md`** — estado de Workspaces actualizado: de "Fase 0 sin endpoints HTTP" a endpoints documentados + capabilities.
- **`security-conventions.md`** — sección nueva para `WorkspaceCapabilitiesPolicy` y `WorkspaceCapabilitiesService`.

---

## [5.3.2] - 2026-06-01

Refactor del módulo de seguridad: payload object en servicios de acceso y matriz de permisos en policies.

### Cambiado

- **`EventAccessService`** — `authorize()` y `can()` ahora reciben un único objeto `EventAccessParams { userId, event, action, activeWorkspaceId? }` en lugar de parámetros posicionales. Idem `WorkspaceAccessService` con `WorkspaceAccessParams { userId, workspace, action }`. Las interfaces `EventRef`, `EventAccessParams`, `WorkspaceRef` y `WorkspaceAccessParams` se exportan desde sus respectivos servicios.
- **`EventPermissionPolicy`** — el `switch/case` fue reemplazado por dos matrices `Record<Role, EventAction[]>` (`WORKSPACE_MEMBER_EVENT_PERMISSIONS` y `EVENT_COLLABORATOR_PERMISSIONS`). Agregar un rol o una acción es una modificación de una línea; TypeScript garantiza exhaustividad.
- **`WorkspacePermissionPolicy`** — ídem con `WORKSPACE_MEMBER_PERMISSIONS`.
- **22 callers** actualizados al nuevo payload object (`EventAccessService`: 18, `WorkspaceAccessService`: 4).

### Corregido

- **`FindInvitationGroupsHandler`** — `workspaceId` no se desestructuraba del payload de la query, por lo que se pasaba `undefined` al servicio de acceso. El check `!activeWorkspaceId` evaluaba como `true` siempre, forzando la verificación solo contra workspace membership y nunca contra `event_collaborators` para colaboradores cross-workspace.

### Documentación

- **ADR-009** (`docs/02-architecture/adr/ADR-009-rbac-permission-model.md`) — documenta el modelo RBAC estático con matriz, instrucciones para extenderlo, y las dos señales concretas que indican cuándo migrar a RBAC dinámico (B2B con permisos por workspace, o roles custom).

---

## [5.3.1] - 2026-06-01

Corrección de autorización en el módulo de invitaciones: los co-organizadores ahora pueden ver y crear grupos de invitación.

### Corregido

- **`FindInvitationGroupsHandler`** — el guard de acceso solo verificaba `event.workspaceId === user.workspaceId`, bloqueando a cualquier colaborador de otro workspace con 403. Ahora, si el workspace no coincide, se consulta `event_collaborators` para verificar si el usuario es colaborador activo (`deletedAt IS NULL`) del evento antes de lanzar `ForbiddenException`.
- **`CreateInvitationGroupHandler`** — mismo problema en `ensureCanCreate`. Ahora también verifica membresía en `event_collaborators` como fallback cuando el workspace no coincide.
- **`FindInvitationGroupsQuery`** — agregado campo `userId` al payload para habilitar la verificación de colaborador en el handler.
- **`InvitationsModule`** — registrado `EventCollaboratorEntity` en `TypeOrmModule.forFeature` para que el repositorio esté disponible en los handlers del módulo.

---

## [5.3.0] - 2026-05-30

Fase 2 — Continuación: portal de cliente, dashboard de workspace, asignación directa de colaboradores y refactor de seguridad.

### Agregado

- **`GET /workspaces/:id/dashboard`** (`GetWorkspaceDashboardController` + `FindWorkspaceDashboardHandler`) — resumen ejecutivo del workspace
  - Conteo de eventos agrupado por estado (`draft`, `published`, `cancelled`, `archived`)
  - Próximos eventos en los siguientes 30 días
  - Total de RSVPs confirmados en eventos publicados
  - Cantidad de eventos asignados por cada miembro del workspace

- **Asignación directa de colaboradores** (`AssignEventToMemberHandler`) — agrega un miembro del workspace como colaborador sin pasar por invitación
  - Requiere acción `INVITE_COLLABORATOR` (owner + admin)
  - Valida que el miembro pertenezca al mismo workspace y tenga rol `ORGANIZER` o superior
  - Previene duplicados: lanza `ConflictException` si ya existe un colaborador activo para ese evento
  - Registra actividad `COLLABORATOR_ASSIGNED` en el timeline del evento

- **Generación de portal de cliente** (`GenerateClientPortalTokenHandler`) — crea un enlace público para ver el evento
  - Nuevo endpoint que usa `EventAction.SHARE_EVENT` (solo owner + admin)
  - Token opaco de 64 caracteres generado con `crypto.randomBytes(32)`
  - Revoca automáticamente tokens activos anteriores del evento antes de emitir el nuevo
  - Retorna `{ token, url }` al solicitante

- **`GET /p/event/:token`** (`GetEventByPortalTokenController`) — endpoint público sin JWT para el portal de cliente
  - Busca el token en `client_portal_tokens` verificando que no esté revocado (`revokedAt IS NULL`)
  - Retorna datos públicos del evento + total de RSVPs confirmados

- **`ClientPortalTokenEntity`** (`src/domain/entities/client-portal-token.entity.ts`) — tabla dedicada para tokens del portal de cliente
  - Campos: `id`, `token` (varchar 64, unique), `eventId`, `createdById`, `createdAt`, `revokedAt`
  - FK a `events` con `onDelete: CASCADE` y a `users` con `onDelete: CASCADE`
  - Índice `IDX_CPT_EVENT_ID` sobre `event_id`

- **Migración `AddClientPortalTokenToEvents`** — crea tabla `client_portal_tokens` (reemplaza el enfoque de columna en `EventEntity`)

- **`EventAction.SHARE_EVENT`** — nueva acción en el enum de acciones de evento; solo roles `OWNER` y `ADMIN` pueden ejecutarla

- **`EventActivityAction.COLLABORATOR_ASSIGNED`** — nueva acción de actividad para asignación directa de colaboradores al timeline del evento

- **`EventActivityAction.CLIENT_PORTAL_ACCESSED`** (reservado) — documentado en el enum con comentario explícito; no se registra en el timeline; reservado para una futura tabla `client_portal_access_log` de analítica/gobernanza

- **`EventActivitySubjectType.COLLABORATOR`** — nuevo tipo de sujeto para actividades relacionadas con colaboradores

- **`EventPermissionPolicy`** (`src/shared/security/policies/event-permission.policy.ts`) — clase de política pura con métodos estáticos
  - `workspaceMemberCan(role, action): boolean` — matriz de permisos por rol de miembro
  - `eventCollaboratorCan(role, action): boolean` — matriz de permisos por rol de colaborador
  - Sin dependencias de NestJS, testeable de forma aislada

- **`WorkspacePermissionPolicy`** (`src/shared/security/policies/workspace-permission.policy.ts`) — clase de política pura con métodos estáticos
  - `memberCan(role, action): boolean` — matriz de permisos por rol de workspace

### Cambiado

- **`EventAccessService`** — refactorizado para mayor claridad semántica y separación de responsabilidades
  - `assertOwnership(userWorkspaceId, eventWorkspaceId, action)` → `requireSameWorkspace(userWorkspaceId, eventWorkspaceId)` — sin parámetro `action`, mensaje genérico
  - `assertCan(userId, event, action)` → `authorize(userId, event, action)` — delegación explícita a `EventPermissionPolicy`
  - Lógica de matrices de permisos extraída a `EventPermissionPolicy`
  - 10 call sites actualizados

- **`WorkspaceAccessService`** — refactorizado con la misma semántica
  - `assertOwnership(userId, ownerId, action)` → `requireOwner(userId, ownerId)` — sin parámetro `action`; elimina el hack `'update_settings' as any`
  - `assertCan(actorId, workspace, action)` → `authorize(actorId, workspace, action)` — delegación a `WorkspacePermissionPolicy`
  - Lógica de permisos extraída a `WorkspacePermissionPolicy`
  - 6 call sites actualizados

- **`resolveRepository` aplicado de forma consistente** — reemplazados todos los ternarios `entityManager ? entityManager.getRepository(X) : this.xRepo` por `resolveRepository(this.xRepo, entityManager)` en los handlers que aún los tenían:
  - `invite-event-collaborator.handler.ts`
  - `invite-workspace-member.handler.ts`
  - `request-event-claim.handler.ts`
  - `update-workspace-member-role.handler.ts`
  - `invitations/commands/add-guest/add-guest.handler.ts`

---

## [5.2.0] - 2026-05-30

Fase 2 — Gestión de Workspaces + Auth Sessions persistidas: API completa de workspaces, rotación de refresh tokens respaldada por base de datos, switch de workspace activo y servicio de permisos por rol.

### Agregado

- **Módulo `workspaces`** (`src/workspaces/`) — API de gestión de workspaces
  - `POST /workspaces` — crear workspace de equipo; genera slug único a partir del nombre; crea al creador como miembro con rol `OWNER` en transacción atómica
  - `PATCH /workspaces/:id` — actualizar `name` y/o `contactEmail`; requiere rol `OWNER` o `ADMIN` (evaluado por `WorkspaceAccessService`)
  - `GET /workspaces/mine` — listar todos los workspaces en los que el usuario tiene membresía, ordenados por `createdAt ASC`
  - `GET /workspaces/:id` — obtener workspace por ID; requiere ser el `owner` del workspace

- **`POST /workspaces/:id/switch`** (`SwitchWorkspaceController` + `SwitchWorkspaceHandler`) — cambiar workspace activo
  - Valida que el usuario sea `owner` o miembro activo del workspace destino
  - Rota la sesión: revoca la sesión actual (`revokedAt`, `replacedBySessionId`) y crea una nueva con el `workspaceId` del workspace destino
  - Emite nuevos `accessToken` y `refreshToken` con el contexto del workspace seleccionado

- **`AuthSessionEntity`** (`src/domain/entities/auth-session.entity.ts`) — entidad de sesiones de autenticación persistidas
  - Campos: `id`, `refreshTokenHash`, `expiresAt`, `revokedAt`, `lastUsedAt`, `userAgent`, `ipAddress`, `replacedBySessionId`, `workspaceId`, `userId`
  - FK hacia `users` con `onDelete: CASCADE`

- **Migración `CreateAuthSessionsTable`** — crea tabla `auth_sessions` con índices sobre `user_id` y `expires_at`; FK hacia `workspaces` con `onDelete: SET NULL`

- **`WorkspaceAccessService`** (`src/shared/security/services/workspace-access.service.ts`) — servicio de autorización con jerarquía de roles
  - `assertOwnership(userId, ownerId, action)` — verificación síncrona (Fase B2C actual): lanza `ForbiddenException` si el usuario no es el owner
  - `assertCan(actorId, workspace, action)` — verificación asíncrona con lookup a `workspace_members` (preparado para Fase B2B)
  - `can(actorId, workspace, action)` — retorna `boolean`; matriz de permisos: `OWNER` → todo, `ADMIN` → VIEW/MANAGE_MEMBERS/MANAGE_EVENTS/UPDATE_SETTINGS, `ORGANIZER` → VIEW/MANAGE_EVENTS, `VIEWER`/`CLIENT` → VIEW

- **`WorkspaceMemberInvitationEntity`** (`src/domain/entities/workspace-member-invitation.entity.ts`) — infraestructura para invitaciones a workspace; campos: `role`, `recipientEmail`, `acceptToken`, `status`, `tokenExpiresAt`, `invitedById`, `workspaceId`

### Cambiado

- **`RefreshTokenHandler`** — refactorizado para usar `AuthSessionEntity` en lugar de cualquier mecanismo anterior
  - Implementa rotación de refresh tokens: cada uso invalida el token anterior (`revokedAt` + `replacedBySessionId`) y emite uno nuevo con nueva sesión
  - Detección de reuso: si el hash no coincide, revoca la sesión inmediatamente (posible token robado)
  - Conserva el `workspaceId` activo de la sesión anterior al rotar; si no tiene workspace, resuelve el workspace personal del usuario

- **`JwtStrategy`** — ahora valida en cada request autenticado que el `userId` tiene acceso al `workspaceId` embebido en el token (owner directo o membresía activa en `workspace_members`); lanza `UnauthorizedException` si el workspace no existe o el usuario no tiene acceso

### Fixed

- **`GET /workspaces/mine` no retornaba datos** — `GetMyWorkspacesController` estaba registrado después de `GetWorkspaceController` en `HttpControllers`; NestJS resolvía `/workspaces/mine` como `/:id = "mine"`. Solucionado reordenando los controladores para que la ruta estática preceda al parámetro dinámico.

---

## [5.1.0] - 2026-05-29

Fase 1 — Colaboración B2C: módulos `event-collaborators` y `event-ownership` con flujos completos de invitación, transferencia y claim de eventos.

### Agregado

- **Módulo `event-collaborators`** (`src/event-collaborators/`) — acceso compartido al evento
  - `POST /events/:id/collaborators` — invitar colaborador (JWT requerido)
  - `GET /events/:eventId/collaborators` — listar colaboradores con datos de usuario (JWT requerido)
  - `DELETE /events/:eventId/collaborators/:collaboratorId` — remover colaborador (JWT requerido)
  - `POST /invitations/event/accept` — body: `{ token }` — aceptar invitación, público
  - `POST /invitations/event/reject` — body: `{ token }` — rechazar invitación, público
  - Genera token de 7 días con `crypto.randomBytes`; lanza `InviteeNotRegisteredException` si el email del invitado no tiene cuenta registrada
  - Aceptar es atómico: marca invitación como ACCEPTED + crea `EventCollaboratorEntity` en una sola transacción

- **Módulo `event-ownership`** (`src/event-ownership/`) — propiedad exclusiva del evento
  - `POST /events/:id/transfer` — transferir ownership a otro usuario (JWT requerido)
  - `POST /events/:eventId/claim/request` — solicitar código de verificación (JWT requerido)
  - `POST /events/:eventId/claim/verify` — body: `{ code }` — verificar y reclamar (JWT requerido)
  - Claim: código de 6 dígitos hasheado con bcrypt, expiración de 15 min, enviado al `contactEmail` del evento
  - Verify claim: transacción atómica entre `EventEntity.workspaceId` y `EventClaimRequestEntity.usedAt` — invariante de negocio

- **`EventClaimRequestEntity`** y migración `CreateEventClaimRequestsTable` (tabla `event_claim_requests`)

- **Domain events para coordinación cross-aggregate** (ADR-007)
  - `OwnershipTransferredDomainEvent` — notificación al nuevo owner + cleanup de colaborador previo via listeners
  - `EventClaimedDomainEvent` — notificación al owner anterior + cleanup de colaborador previo via listeners

- **Métodos en `NotificationsService`**
  - `sendEventCollaboratorInvitation(to, eventTitle, inviterName, acceptUrl)`
  - `sendEventOwnershipTransferred(to, eventTitle, eventId)`
  - `sendEventClaimVerificationCode(to, eventTitle, code, expiresInMinutes)`
  - `sendEventClaimedPreviousOwner(to, eventTitle, newOwnerName)`

- **ADRs documentados**
  - ADR-006 — Separación `event-collaborators` vs `event-ownership`
  - ADR-007 — Un comando, un agregado: coordinación cross-aggregate via EventBus
  - ADR-008 — Scope del activity log: evento vs. gobernanza de acceso

### Decisiones arquitectónicas

- **Un comando, un agregado** (ADR-007): `TransferEventOwnershipHandler` refactorizado para extender `UpdateEntityHandler<EventEntity>`; el cleanup de `EventCollaboratorEntity` se delega a un listener que reacciona a `OwnershipTransferredDomainEvent`
- **Activity log** (ADR-008): los eventos de colaboración y ownership (`COLLABORATOR_*`, `OWNERSHIP_TRANSFERRED`, `EVENT_CLAIMED`) **no se registran en `event_activity`** — son gobernanza de acceso, no actividad del evento. El diseño futuro del `workspace_audit_log` está documentado en ADR-008

---

## [5.0.0] - 2026-05-28

Fase 0 del modelo Workspace: migración de ownership de eventos de `owner_id` a `workspace_id` e integración transaccional del workspace personal en el flujo de registro y autenticación.

### Breaking Changes

- **`events.owner_id` eliminado** — la FK de propiedad de eventos ahora es `workspace_id` (FK → `workspaces.id`); entornos con el esquema anterior requieren drop + recreación completa de la base de datos
- **Payload del JWT** incluye `workspaceId` — todos los access tokens existentes son inválidos; el frontend debe re-autenticar tras el despliegue
- **`POST /api/auth/login`** falla con 401 si el usuario autenticado no tiene workspace personal asociado (condición no alcanzable en nuevas cuentas registradas tras este release)
- **Migraciones reescritas desde cero** — 12 archivos numerados `1750000000001–012` reemplazan la serie `1710000000001–007`; solo es compatible con bases de datos nuevas

### Agregado

- **5 nuevas tablas**: `workspaces`, `workspace_invitations`, `workspace_members`, `event_collaborators`, `event_collaborator_invitations`
- **5 nuevas entidades TypeORM** — `WorkspaceEntity`, `WorkspaceMemberEntity`, `WorkspaceInvitationEntity`, `EventCollaboratorEntity`, `EventCollaboratorInvitationEntity`
- **`WorkspacesModule`** (`src/workspaces/`) — `CreateWorkspaceCommand/Handler`, `FindWorkspaceQuery/Handler` (interno, sin endpoint HTTP aún)
- **`WorkspaceAccessService`** en `src/shared/security/` — `assertOwnership(userId, workspaceOwnerId, action: WorkspaceAction)` (Fase 0: comparación directa de IDs)
- **`EventAccessService`** en `src/shared/security/` — `assertOwnership(userWorkspaceId, eventWorkspaceId, action: EventAction)` (Fase 0: comparación directa de IDs)
- **Enums de dominio** — `WorkspaceType`, `WorkspaceMemberRole`, `WorkspaceInvitationStatus`, `EventCollaboratorRole`, `EventCollaboratorInvitationStatus`, `WorkspaceAction`, `EventAction`
- **`EventEntity.contactEmail`** — campo nullable para el futuro flujo de claim de evento
- **Seeders** — `WorkspaceSeeder`, `WorkspaceMemberSeeder`, `WorkspaceInvitationSeeder`; tres perfiles (Ana Torres B2B owner, Carlos Mendoza B2B organizer, José García B2C)
- **Documentación** — `docs/03-domain/workspace-model.md`, `docs/02-architecture/adr/ADR-005-workspace-model-b2c-b2b-refactor.md`, `docs/08-refactoring/` (plan de 4 fases)

### Cambiado

- **`POST /api/auth/register`** — crea workspace personal + `workspace_member` con `role=OWNER` en la misma transacción que el usuario
- **`POST /api/auth/login`** / **`POST /api/auth/refresh`** — resuelven el workspace personal del usuario e incluyen `workspaceId` en el access token generado
- **`AuthenticatedUser` / `AccessTokenPayload`** — nuevo campo obligatorio `workspaceId: string`
- **`EventEntity`** — `ownerId` reemplazado por `workspaceId`; nuevas relaciones `collaborators` y `collaboratorInvitations`
- **`CreateEventHandler`** — asigna `event.workspaceId` desde el JWT (reemplaza `ownerId`)
- **`FindPaginatedEventsHandler`** — filtra por `workspace_id = :workspaceId` (reemplaza `owner_id`)
- **`UpdateEventHandler`, `PublishEventHandler`, `CancelEventHandler`, `ArchiveEventHandler`** — usan `EventAccessService.assertOwnership()` en lugar de comparación inline de `owner_id`
- **`FindOneEventController`** — usa `EventAccessService.assertOwnership(..., EventAction.VIEW)`

---

## [4.0.0] - 2026-05-28

Normalización masiva de nomenclatura del dominio — alineación de campos, entidades y tabla de colaboradores.

### Breaking Changes

- **Campos renombrados en request DTOs** — todos los consumidores del API deben actualizarse:
  - `eventType` → `type` (crear y actualizar evento, filtros de listado)
  - `locationName` → `venueName` (crear y actualizar evento)
  - `locationAddress` → `venueAddress` (crear y actualizar evento)
  - `rsvpEnabled` → `canRsvp` (crear/actualizar evento, filtros de listado)
  - `willAttend` → `isAttending` (registro de asistencia del organizador y flujo público de RSVP)
  - `confirmedOpenCompanionCount` → `confirmedCompanions` (submit public RSVP)

- **Campos renombrados en response DTOs** — todos los consumidores deben actualizarse:
  - `eventType` → `type` (detalle y listado de evento, dashboard, RSVP público)
  - `locationName` → `venueName` (detalle de evento, RSVP público)
  - `locationAddress` → `venueAddress` (detalle de evento, RSVP público)
  - `rsvpEnabled` → `canRsvp` (detalle y listado de evento, dashboard)
  - `eventLocationName` → `eventVenueName` (dashboard)
  - `willAttend` → `isAttending` (guest, RSVP overview, RSVP público)
  - `invitationCode` → `code` (invitation group, RSVP overview, RSVP público)
  - `invitationLabel` → `label` (invitation group, RSVP overview, RSVP público)
  - `openCompanionCapacity` → `companionLimit` (invitation group, RSVP overview, RSVP público)
  - `confirmedOpenCompanionCount` → `confirmedCompanions` (RSVP, RSVP overview, RSVP público)

- **Tabla `event_invitations` → `event_collaborator_invitations`** — requiere re-ejecutar migraciones en entornos no-dev; la FK desde `event_collaborators` se actualiza en consecuencia.

- **Columnas de base de datos renombradas** (en tabla `invitation_groups` y `rsvps`):
  - `invitation_code` → `code`
  - `invitation_label` → `label`
  - `open_companion_capacity` → `companion_limit`
  - `confirmed_open_companion_count` → `confirmed_companions`

### Cambiado

- **`EventInvitationEntity` → `EventCollaboratorInvitationEntity`** — clase, archivo, tabla y enum `EventInvitationStatus` → `EventCollaboratorInvitationStatus` renombrados para eliminar ambigüedad con `InvitationGroupEntity`
- **Relación `event.invitations` → `event.collaboratorInvitations`** en `EventEntity`
- Documentación actualizada en todos los módulos afectados (`events`, `invitations`, `rsvp`, `public`, `dashboard`, `guest-management-domain`, `activity-timeline-domain`)

---

## [3.7.2] - 2026-05-27

### Corregido

- **`timezone: 'Z'` en config de TypeORM** (`app.module.ts`) — sin esta opción, TypeORM interpretaba los valores `DATETIME` de MySQL como hora local del servidor (Chile, UTC−3), lo que causaba un desfase de +3 h al serializar con `.toISOString()`. Los timestamps del timeline se exponían 3 horas adelantados respecto a la hora real de inserción. La opción `'Z'` le indica a TypeORM que la base de datos almacena UTC, eliminando la doble conversión.

---

## [3.7.1] - 2026-05-25

Refactoring interno de la infraestructura CQRS y el módulo de actividad — sin cambios en el contrato de API.

### Cambiado

- **`resolveRepository()` reemplaza la herencia de `TransactionalCommandHandler` / `TransactionalQueryHandler`** — se eliminaron ambas clases base; la lógica de resolución de repositorio transaccional vive ahora en `src/shared/utils/repository.utils.ts` y se llama directamente en cada handler que la necesita.
- **Interfaces `ICreateActivityLoggable` / `IUpdateActivityLoggable`** en `shared/cqrs/activity-logging/` — reemplazan el hook `declareActivity()` que vivía en los handlers base. Los handlers que quieren loguear actividad implementan la interfaz, inyectan `EventBus` en su propio constructor y publican el evento en el hook `afterCreate` / `afterUpdate`.
- **Eventos de dominio específicos** reemplazan las clases genéricas `ActivityEntityCreatedEvent` / `ActivityEntityUpdatedEvent` (eliminadas):
  - `EventActivityCreatedEvent` — en `src/domain/activity/`
  - `EventActivityUpdatedEvent` — en `src/domain/activity/`
- **Listeners renombrados** en `src/activity/listeners/` — de `entity-created-activity.handler.ts` / `entity-updated-activity.handler.ts` a `event-activity-created.handler.ts` / `event-activity-updated.handler.ts`; clases `EventActivityCreatedHandler` / `EventActivityUpdatedHandler`. Decorados con `@EventsHandler(EventActivityCreatedEvent)` / `@EventsHandler(EventActivityUpdatedEvent)` — enrutamiento por clase, sin cast.
- **`EventActivityModule` → `ActivityModule`** — renombrado en `src/activity/activity.module.ts`; repositionado como hub centralizado para registros de actividad del dominio (hoy: eventos; extensible a guests, orgs, etc.).
- **Imports de módulo limpiados** — `EventsModule` e `InvitationsModule` dejaron de importar `ActivityModule` (sus handlers solo usan `EventBus.publish()`, no inyectan `EventActivityLogService`). `PublicModule` conserva el import porque `SubmitPublicRsvpHandler` inyecta `EventActivityLogService` directamente.
- **Carpeta `shared/cqrs/activity-logging/`** — unifica el anterior split entre `capabilities/` y `activity/`; expone `CreateActivityConfig`, `UpdateActivityConfig`, `ICreateActivityLoggable`, `IUpdateActivityLoggable`.

### Removido

- `TransactionalCommandHandler` (`src/shared/cqrs/commands/handlers/transactional-command.handler.ts`)
- `TransactionalQueryHandler` (`src/shared/cqrs/queries/handlers/transactional-query.handler.ts`)
- `ActivityEntityCreatedEvent` / `ActivityEntityUpdatedEvent` (clases genéricas en `shared/cqrs/` — reemplazadas por las específicas del dominio en `domain/activity/`)
- Hook `declareActivity()` de `CreateEntityHandler` / `UpdateEntityHandler` (reemplazado por el patrón de interfaces + `afterCreate` / `afterUpdate`)

---

## [3.7.0] - 2026-05-24

Activity Timeline: bitácora cronológica de actividad por evento.

### Agregado

- **Endpoint `GET /api/events/:eventId/timeline`** — bitácora cronológica de acciones sobre un evento
  - Paginación por cursor opaco base64url (default `limit=20`, máximo `100`).
  - Orden `created_at DESC, id DESC` con filtro lexicográfico para estabilidad bajo inserts concurrentes.
  - Validación de propiedad: sólo el `ownerId` del evento puede leer su timeline (404/403).
  - Cursor inválido → primera página (tolerante a cursors viejos del cliente).
  - `GetEventTimelineQuery` / `GetEventTimelineHandler` / `GetEventTimelineController` / `GetEventTimelineRequestDto` / `GetEventTimelineResult`.
- **Módulo `EventActivityModule`** (`src/activity/`) — infraestructura del timeline
  - `EventActivityLogService.log()` con soporte opcional de `EntityManager` para transacciones.
  - 2 listeners genéricos (`EntityCreatedActivityHandler`, `EntityUpdatedActivityHandler`) que escuchan eventos de dominio publicados por los handlers base y persisten en `event_activity`.
  - Registrado en `AppModule`; importado por `EventsModule`, `InvitationsModule` y `PublicModule`.
- **Tabla `event_activity`** (migración `1710000000007-CreateEventActivityTable`)
  - Columnas: `id`, `event_id`, `actor_user_id`, `actor_label`, `action` (enum), `subject_type`, `subject_id`, `subject_label`, `changes` (JSON), `metadata` (JSON), `created_at`.
  - Índice compuesto `(event_id, created_at)` + FKs a `events` (CASCADE) y `users` (SET NULL).
- **Catálogo `EventActivityAction`** — 12 acciones registrables:
  - Event: `EVENT_CREATED`, `EVENT_UPDATED`, `EVENT_PUBLISHED`, `EVENT_CANCELLED`, `EVENT_ARCHIVED`
  - InvitationGroup: `INVITATION_GROUP_CREATED`, `INVITATION_GROUP_UPDATED`
  - Guest: `GUEST_ADDED`, `GUEST_UPDATED`, `GUEST_PROMOTED_TO_CONTACT`, `GUEST_ATTENDANCE_CONFIRMED`
  - RSVP público: `RSVP_SUBMITTED` (con `actor_user_id = null`).
- **Hook `declareActivity` en `CreateEntityHandler` / `UpdateEntityHandler`** — opt-in, declarativo
  - Cada subclase declara qué loguear; el base toma snapshot pre-mutación, publica `EntityCreatedEvent` / `EntityUpdatedEvent` con la declaración.
  - Acepta `context` (`TCreationContext` / `TUpdateContext`) para casos donde el `eventId` debe resolverse vía datos derivados (ej. `AddGuestHandler`).
  - Sin override: comportamiento idéntico al previo (backward-compatible). Constructor recibe `EventBus` opcional.
- **Constantes de campos trackeables** en directorios `constants/` por feature:
  - `src/events/constants/event-trackable-fields.ts`
  - `src/invitations/constants/guest-trackable-fields.ts`
  - `src/invitations/constants/invitation-group-trackable-fields.ts`
- **Helper genérico `computeChanges()` y tipos `FieldChange` / `EntityChanges`** en `src/shared/utils/changes.utils.ts` — diff field-a-field entre snapshots, normaliza Date → ISO string.
- **Structured logging** en los listeners y `SubmitPublicRsvpHandler.logActivity`: emiten JSON parsable (`activity_log_written` / `activity_log_failed`) con `eventId`, `action`, `subjectType`, `subjectId`, `error`.
- **49 tests unitarios** cubriendo: helper de diff, base handlers (hook + snapshot), listeners (escritura, no-write, propagación de EntityManager, captura de errores), cursor encode/decode, query handler (ownership, paginación, clamping, cursor inválido).

### Cambiado

- **Convención de naming scopeada** — todos los símbolos bound al timeline de evento adoptan prefijo `EventActivity`:
  - `ActivityLogService` → `EventActivityLogService`
  - `ActivityLogInput` → `EventActivityLogInput`
  - `ActivityModule` → `EventActivityModule`
  - `ActivityAction` (enum) → `EventActivityAction`
  - `ActivitySubjectType` (enum) → `EventActivitySubjectType`
  - `UpdateActivityDeclaration` → `UpdateEventActivityDeclaration`
  - `CreateActivityDeclaration` → `CreateEventActivityDeclaration`
  - Motivación: dejar el scope explícito en el nombre y no bloquear la coexistencia con timelines de otros dominios en el futuro (ej. `UserAudit*`).
- **Command payloads de 12 commands incorporan `actorLabel: string`** denormalizado desde `user.fullName` (o el contacto del grupo en RSVP público) para sobrevivir borrados o renombres del actor. Los controllers populan el campo; **sin cambios en los HTTP request DTOs**.
- **`CreateEntityHandler` / `UpdateEntityHandler`** — constructor acepta `EventBus` opcional como segundo parámetro; `execute` toma snapshot inmutable pre-mutación y publica evento de dominio si el subclase declara la activity.

### Sobre atomicidad (limitación documentada)

`EventBus.publish()` de `@nestjs/cqrs` no espera handlers async: si la escritura del log falla, el comando origen ya retornó al cliente. Mitigaciones implementadas: `EntityManager` se propaga al listener para minimizar la ventana, `try/catch` con `Logger.error()` JSON estructurado. Ver ADR-004 para el detalle y la ruta de remediación cuando se necesite atomicidad estricta.

### Documentación

- [ADR-004: Timeline de actividad de evento](./docs/02-architecture/adr/ADR-004-activity-timeline.md) — arquitectura asincrónica con EventBus, alternativas descartadas.
- [Activity Timeline Domain](./docs/03-domain/activity-timeline-domain.md) — vocabulario, modelo de datos, catálogo de acciones, política de retención (forever en MVP).
- [Activity Timeline Module](./docs/04-modules/activity-timeline-module.md) — arquitectura técnica, piezas, estructura de archivos.
- [Plan de implementación](./docs/07-status/activity-timeline-implementation-plan.md) — 8 fases incrementales, todas completas (pendientes los tests e2e contra DB real).

---

## [3.6.0] - 2026-05-23

Cambio de contraseña autenticado y cumplimiento CQRS en handlers existentes.

### Agregado

- **Endpoint `POST /api/auth/change-password`** — permite al organizador autenticado actualizar su contraseña
  - Requiere `JwtAuthGuard`; recibe `currentPassword` y `newPassword`
  - Valida que la contraseña actual sea correcta
  - Rechaza si la nueva contraseña es idéntica a la actual
  - Retorna 200 envelope con mensaje de éxito
  - `ChangePasswordCommand` / `ChangePasswordHandler` (extiende `UpdateEntityHandler`) / `ChangePasswordRequestDto` / `ChangePasswordController`
- **`GetPublicInviteResult`** — tipo de resultado de aplicación para el query de invitación pública, desacoplado de la representación HTTP (`public/queries/get-public-invite/get-public-invite.result.ts`)
- **`toPublicInviteResult()`** — mapper puro de `InvitationGroupEntity` a `GetPublicInviteResult` (`public/mappers/public-invite.mapper.ts`)

### Cambiado

- **Cumplimiento de convenciones CQRS** — seis handlers migrados a handlers base de `shared/cqrs`:
  - `PublishEventHandler`, `CancelEventHandler`, `ArchiveEventHandler` → extienden `UpdateEntityHandler` (antes implementaban `ICommandHandler` directamente con lógica manual duplicada)
  - `ConfirmGuestAttendanceHandler` → extiende `UpdateEntityHandler`; `ConfirmGuestAttendanceCommand` incorpora `entityManager?: EntityManager`
- **`@Injectable()` agregado** en `RegisterUserHandler` y `GetCurrentUserHandler` (faltaba el decorador requerido por NestJS DI)
- **`GetPublicInviteHandler`** y **`SubmitPublicRsvpHandler`** — retornan `GetPublicInviteResult` en lugar de `PublicInviteResponse` (tipo HTTP); `SubmitPublicRsvpHandler` ya no inyecta ni depende de `GetPublicInviteHandler`
- **Documentación** — `cqrs-conventions.md` incorpora la convención de `result.ts`: cuándo aplica, reglas, ejemplos activos y estructura de carpeta

---

## [3.5.0] - 2026-05-21

Módulo `public` con flujo de confirmación pública de RSVP sin autenticación.

### Agregado

- **Módulo `PublicModule`** (`src/public/`) — nuevo módulo sin JWT para el flujo del invitado
  - Endpoint `GET /api/public/invite/:invitationCode` — obtiene información del evento e invitación por código único
    - Retorna datos del evento (`title`, `eventType`, `startsAt`, `timeZone`, `locationName`, `locationAddress`) y del grupo (`invitationCode`, `invitationLabel`, `openCompanionCapacity`, `rsvp`, `guests`)
    - Valida que el grupo no esté archivado (`archivedAt IS NULL`)
    - Valida que el evento esté en estado `published`
    - Valida que el evento tenga `rsvpEnabled: true`
    - Retorna 404 en todos los casos de acceso inválido (sin revelar existencia del recurso)
  - Endpoint `POST /api/public/invite/:invitationCode/rsvp` — registra la respuesta del invitado
    - Acepta `status: 'confirmed' | 'declined'`, `confirmedOpenCompanionCount` y `guestAttendance[]`
    - Retorna 400 si `confirmedOpenCompanionCount` supera `openCompanionCapacity`
    - Retorna 400 si algún `guestId` no pertenece al grupo
    - Al confirmar: actualiza `willAttend` por invitado según `guestAttendance`; calcula `confirmedGuestCount` como total de entradas con `willAttend: true`
    - Al declinar: fuerza `willAttend: false` en todos los guests del grupo; `confirmedGuestCount = 0`, `confirmedOpenCompanionCount = 0`
    - Upsert del `RsvpEntity`: crea si no existe, actualiza si ya hay una respuesta previa
    - Retorna la misma estructura que el GET para que el cliente actualice su estado directamente
- **`GetPublicInviteQuery`** y **`GetPublicInviteHandler`** — handler de consulta sin restricción de owner
- **`SubmitPublicRsvpCommand`** y **`SubmitPublicRsvpHandler`** — handler de comando sin restricción de owner; `GetPublicInviteHandler` inyectado para reutilizar la serialización de respuesta
- **`GetPublicInviteController`** y **`SubmitPublicRsvpController`** — controladores sin `JwtAuthGuard`
- **`SubmitPublicRsvpRequestDto`** — DTO con validaciones: `@IsEnum`, `@IsInt`, `@Min`, `@IsArray`, `@ValidateNested`
- **Tipos de respuesta** en `public-invite.response.ts`: `PublicInviteResponse`, `PublicRsvpInfo`, `PublicGuestItem`

---

## [3.4.0] - 2026-05-20

Granularidad de rangos etarios en invitados y analítica avanzada del dashboard.

### Agregado

- **Enum `GuestAgeGroup` expandido a 4 valores** — `child` (0–12), `teen` (13–17), `adult` (18–64), `senior` (65+)
  - Migración `CreateGuestsTable` actualizada para aceptar los 4 valores en la columna `age_group`
  - Permite segmentación etaria completa en el formulario de invitados
- **Campos de desglose etario en `DashboardEventItem`** — `seniorsCount`, `teensCount` (se suman a los existentes `adultsCount`, `childrenCount`, `confirmedOpenCompanions`)
  - Calculados con `SUM(CASE WHEN guest.age_group = '...' ...)` en `GetDashboardHandler`
- **Endpoint `GET /api/dashboard/response-speed`** — velocidad de respuesta promedio por evento
  - Devuelve el tiempo promedio en horas entre la creación del grupo y la confirmación del RSVP
- **Endpoint `GET /api/dashboard/weekday-activity`** — distribución de RSVPs por día de la semana
  - Retorna conteo de respuestas RSVP agrupadas por día (Lunes–Domingo)
- **Endpoint `GET /api/dashboard/guest-growth`** — crecimiento diario de invitados en los últimos 30 días
  - Serie temporal con `date` y `count` por cada día con al menos un invitado creado

---

## [3.3.0] - 2026-05-20

Módulo RSVP con endpoints de overview y detalle, registro de asistencia de invitados y filtros server-side en listado de eventos.

### Agregado

- **Módulo `RsvpModule`** (`src/rsvp/`) — nuevo módulo de gestión de RSVP del organizador
  - Endpoint `GET /api/rsvp/overview` — Resumen agregado de RSVP cross-event del usuario autenticado
    - Retorna eventos con `rsvpEnabled: true` en estado distinto de `archived`, ordenados por `startsAt DESC`
    - Respuesta en formato de conteos agregados: `totalGuests`, `confirmedGuests`, `declinedGuests`, `pendingGuests`, `confirmedOpenCompanions`, `confirmationRate`
    - Solo incluye eventos con al menos un grupo activo (`HAVING COUNT(group) > 0`)
    - Consulta SQL agregada con `getRawMany()` — no carga entidades completas
  - Endpoint `GET /api/rsvp/overview/:eventId` — Detalle de RSVP de un evento específico
    - Retorna el evento con sus invitation groups activos, guests no removidos y el RSVP de cada grupo
    - Valida ownership: solo el propietario del evento puede acceder al detalle
    - Retorna 403 si el evento no pertenece al usuario autenticado, 404 si no existe
  - `GetRsvpOverviewHandler` — query SQL agregada con `createQueryBuilder` + `getRawMany`
  - `GetRsvpEventDetailHandler` — query ORM con relaciones completas (groups, guests, rsvp)
  - Interfaces de respuesta: `RsvpEventSummaryItem` (overview), `RsvpEventDetailItem`, `RsvpOverviewGroupItem`, `RsvpOverviewGuestItem` (detail)

- **Endpoint `PATCH /api/guests/:id/attendance`** — Registro de asistencia del invitado por el organizador
  - Actualiza `willAttend: boolean | null` en el invitado indicado
  - `null` revierte a "sin respuesta", `true` confirma asistencia, `false` rechaza
  - Valida ownership a través de `guest → invitationGroup → event`
  - `ConfirmGuestAttendanceCommand` + `ConfirmGuestAttendanceHandler`
  - `ConfirmGuestAttendanceController` en `guests/:id/attendance`
  - Retorna `GuestResponseDto` completo tras la actualización

- **Campo `willAttend: boolean | null`** en `GuestEntity`
  - Columna `will_attend` (`boolean`, nullable, default `null`) en migración `CreateGuestsTable`
  - `GuestResponseDto` ahora expone `willAttend` vía `@Expose()`

- **Filtros opcionales en `GET /api/events`**
  - `?status=<EventStatus>` — filtra eventos por estado del ciclo de vida (`draft`, `published`, `cancelled`, `archived`)
  - `?period=upcoming|past` — filtra por dimensión temporal relativa: `upcoming` (startsAt > NOW) / `past` (startsAt ≤ NOW)
  - Ambos filtros son independientes y combinables con los filtros existentes (`search`, `eventType`, `rsvpEnabled`)

---

## [3.2.0] - 2026-05-18

Acción dedicada para cambio de contacto principal del grupo de invitación.

### Agregado

- Endpoint `PATCH /api/guests/:id/promote` — Promover invitado a contacto principal del grupo
  - Swap atómico dentro de una transacción: demota al contacto actual (`isGroupContact: false`) y promueve al guest indicado (`isGroupContact: true`)
  - Valida ownership a través de la cadena `guest → invitationGroup → event`
  - Valida que el candidato tenga al menos un medio de contacto (`email` o `phone`)
  - Idempotente: si el guest ya es el contacto principal, retorna el guest sin error
- `PromoteGuestToContactCommand` y `PromoteGuestToContactHandler` — custom handler con transacción propia, no extiende la base abstracta
- `PromoteGuestToContactController` registrado en `guests/:id/promote`

### Decisión de diseño

El cambio de contacto principal se modela como un comando propio en lugar de un campo en `UpdateGuestCommand` o `AddGuestCommand`. La operación afecta a dos entidades simultáneamente, tiene validaciones propias y es semánticamente distinta de editar datos de un invitado. Encapsularla en su propio comando refleja el lenguaje del dominio y mantiene `UpdateGuestCommand` y `AddGuestCommand` con responsabilidades simples.

---

## [3.1.0] - 2026-05-17

Edición de grupos de invitación y guests — dos nuevos endpoints PATCH en el módulo de invitaciones.

### Agregado

- Endpoint `PATCH /api/invitation-groups/:id` — Edición de grupo de invitación
  - Actualiza `invitationLabel` y `openCompanionCapacity`
  - Valida ownership del evento a través de la relación `invitationGroup → event`
  - Valida invariante de dominio: no permite reducir `openCompanionCapacity` por debajo de `rsvp.confirmedOpenCompanionCount` cuando el RSVP está confirmado
- Endpoint `PATCH /api/guests/:id` — Edición de invitado nominal
  - Actualiza `fullName`, `ageGroup`, `email` y `phone`
  - Valida ownership a través de la cadena `guest → invitationGroup → event`
  - Si el guest es `isGroupContact`, valida que el resultado final conserve al menos un medio de contacto (`email` o `phone`)
  - Reutilizable para futuros guests adicionales (no es exclusivo del contacto principal)
- `UpdateInvitationGroupCommand` y `UpdateInvitationGroupHandler` — extiende `UpdateEntityHandler`
- `UpdateGuestCommand` y `UpdateGuestHandler` — extiende `UpdateEntityHandler`
- `UpdateInvitationGroupController`, `UpdateInvitationGroupRequestDto`
- `UpdateGuestController`, `UpdateGuestRequestDto`
- `GuestResponseDto` — DTO de respuesta reutilizable para entidades `Guest`

### Cambiado

- `InvitationGroupResponseDto` ahora expone `primaryGuest` con datos completos del contacto del grupo (`id`, `fullName`, `ageGroup`, `email`, `phone`). Campo aditivo — no rompe consumidores existentes.

## [3.0.0] - 2026-05-16

Alineación del contrato de respuesta del módulo de invitaciones y endurecimiento de la validación de contacto del grupo.

### Breaking Changes

- `POST /events/:eventId/invitation-groups` ahora retorna el mismo shape que `GET /events/:eventId/invitation-groups`: incluye `primaryGuestName`, `rsvpStatus` y `guestCount`; ya no retorna `updatedAt` ni `archivedAt`
- `primaryGuest.email` y `primaryGuest.phone` dejan de ser independientemente opcionales: se requiere al menos uno de los dos; enviar ambos vacíos retorna 400

### Cambiado

- `InvitationGroupResponseDto` unificado: absorbe los campos y transforms del antiguo `InvitationGroupListItemResponseDto`
- `FindInvitationGroupsController` usa `InvitationGroupResponseDto` en lugar del DTO de lista eliminado
- `CreateInvitationGroupHandler` recarga la entidad con relaciones `{ guests, rsvp }` al final de la transacción para que los `@Transform` del DTO puedan derivar `primaryGuestName`, `rsvpStatus` y `guestCount`
- `PrimaryGuestRequestDto`: `email` y `phone` usan `@ValidateIf` para requerir al menos uno; eliminado `@IsOptional` individual

### Removido

- `InvitationGroupListItemResponseDto` y su archivo `invitation-group-list-item.response.dto.ts` (fusionado en `InvitationGroupResponseDto`)

## [2.2.0] - 2026-05-15

Refactoring de diseño del módulo de invitaciones: simplificación del modelo de datos, alineación terminológica y renaming del módulo.

### Cambiado

- Módulo renombrado de `GuestsModule` (`src/guests/`) a `InvitationsModule` (`src/invitations/`) para reflejar correctamente su propósito: gestionar la unidad completa de invitación (grupo, guests y RSVP)
- Método `createPrimaryGuest` renombrado a `createGroupContact` en `CreateInvitationGroupHandler` para alinear con la terminología del dominio (`isGroupContact`)
- Comentarios del handler actualizados para hacer explícita la correspondencia entre `primaryGuest` (API) e `isGroupContact` (dominio)
- Documentación del módulo actualizada: `docs/04-modules/guests-module.md` → `docs/04-modules/invitations-module.md`

### Removido

- Campos `contactEmail` y `contactPhone` de `InvitationGroupEntity`, migration, request DTO, response DTOs y payload del comando
- Lógica de fallback silencioso que copiaba email/phone del `primaryGuest` al grupo cuando los campos de contacto del grupo no se proveían
- Sección "Canal de Contacto del Grupo" del formulario de creación en el frontend
- Campos `contactEmail` y `contactPhone` de los tipos frontend `InvitationGroup` y `CreateInvitationGroupPayload`

### Decisión de diseño

`contactEmail` y `contactPhone` eran redundantes: el dominio define que el contacto del grupo es el `Guest` con `isGroupContact: true`, que ya posee sus propios campos `email` y `phone`. Mantener ambos creaba dos fuentes de verdad que podían divergir silenciosamente.

## [2.1.0] - 2026-05-13

Release minor con nueva funcionalidad de cálculo temporal en DTOs de respuesta.

### Agregado

- Función `calculateDaysRemaining()` en `src/shared/utils/scheduling.utils.ts`
  - Calcula días de calendario restantes hasta el inicio del evento
  - Usa la timezone del evento como referencia única para ambas fechas
  - Normaliza fechas a inicio de día para cálculo consistente
  - Puede retornar valores negativos si el evento ya pasó
  - Parámetro opcional `now` para facilitar testing

- Campo `daysRemaining: number` en DTOs de respuesta de eventos
  - Agregado a `EventListItemResponseDto`
  - Agregado a `EventDetailResponseDto`
  - Cálculo automático vía decorador `@Transform`
  - Siempre presente en respuestas (no nullable)

### Cambiado

- Imports de `date-fns` en `scheduling.utils.ts` ahora incluyen:
  - `startOfDay`: Para normalizar fechas a inicio de día
  - `differenceInDays`: Para calcular diferencia en días de calendario

### Mejorado

- **Consistencia temporal**: Eliminación de discrepancias cuando cliente y evento están en zonas horarias diferentes
- **Centralización**: Lógica de cálculo temporal ahora vive exclusivamente en backend
- **Precisión**: Cálculo de días siempre usa la misma referencia temporal (timezone del evento)
- **Separación de responsabilidades**: Frontend consume valores temporales sin lógica de negocio

### Técnico

- La función `calculateDaysRemaining` usa `toZonedTime` para convertir tanto `startsAt` como `now` a la timezone del evento antes de calcular
- El cálculo considera días de calendario, no tiempo real transcurrido
- Compatible con eventos pasados, presentes y futuros
- No requiere cambios en entidades ni migraciones (campo derivado, no persistido)

## [2.0.0] - 2026-05-13

Release mayor por cambio incompatible en el contrato de scheduling del módulo de eventos.

### Agregado

- Scheduling de eventos con fecha, hora y zona horaria IANA en los endpoints `POST /api/events` y `PATCH /api/events/:id`
- Persistencia de `starts_at`, `ends_at` y `time_zone` en la entidad de eventos
- Resolver `EventSchedulePayloadResolver` para centralizar validación, normalización y composición del payload de scheduling
- Utilidades timezone-aware basadas en `date-fns` y `date-fns-tz` para conversión UTC/local
- Usuario organizador de desarrollo en el seeder local del backend

### Cambiado

- El contrato de eventos deja de usar el enfoque date-only y ahora normaliza scheduling a UTC conservando la timezone IANA del evento
- Los DTOs de respuesta de eventos exponen `startsAt`, `endsAt` y `timeZone` como representación canónica temporal
- La migración base de eventos consolida columnas de scheduling y `status` desde la creación de la tabla
- Documentación operativa y del módulo de eventos actualizada para reflejar reglas de scheduling, timezone y seeders

### Removido

- Uso del campo legado `event_date` en la creación y actualización de eventos
- Conversión manual de scheduling apoyada en `Intl` dentro del flujo principal del backend

## [1.5.0] - 2026-05-08

### Agregado

- Sistema de estados del ciclo de vida de eventos con cuatro estados: `draft`, `published`, `cancelled`, `archived`
- Campo `status` en la entidad `EventEntity` con valor por defecto `draft`
- Enum `EventStatus` para representar los estados del evento
- Migración `1710000000007-AddStatusToEventsTable` para agregar columna status
- Comando `PublishEventCommand` para publicar eventos (transición draft → published)
- Comando `CancelEventCommand` para cancelar eventos (transición published → cancelled)
- Comando `ArchiveEventCommand` para archivar eventos (transición draft/published/cancelled → archived)
- Handler `PublishEventHandler` con validaciones de estado y propiedad
- Handler `CancelEventHandler` con validaciones de estado y propiedad
- Handler `ArchiveEventHandler` con validaciones de estado y propiedad
- Endpoint `POST /api/events/:id/publish` para publicar eventos
- Endpoint `POST /api/events/:id/cancel` para cancelar eventos
- Endpoint `POST /api/events/:id/archive` para archivar eventos
- Campo `status` en DTOs `EventDetailResponseDto` y `EventListItemResponseDto`
- Documento `docs/03-domain/event-lifecycle-states.md` con descripción completa del sistema de estados

### Cambiado

- Los eventos ahora se crean por defecto en estado `draft` en lugar de no tener estado
- Actualizado `docs/04-modules/events-module.md` con nuevos endpoints y reglas de negocio
- Actualizado `docs/07-status/implementation-status.md` con funcionalidad pendiente

### Mejorado

- Control granular sobre el ciclo de vida de eventos con transiciones validadas
- Mayor seguridad mediante validación de propiedad en transiciones de estado
- Mejor separación de responsabilidades entre edición (PATCH) y transiciones de estado (POST)

## [1.4.0] - 2026-05-06

### Agregado

- Soporte para respuestas HTTP 204 No Content mediante decorador `@NoContentSuccess()`
- Patrón Strategy para gestionar diferentes modos de respuesta HTTP exitosa
- Interfaz `SuccessResponsePolicy` para declarar políticas de respuesta
- Interfaz `SuccessResponseStrategy` para implementar estrategias de respuesta
- Estrategia `EnvelopeSuccessStrategy` para respuestas con envelope (modo por defecto)
- Estrategia `NoContentSuccessStrategy` para respuestas 204 sin body
- Validaciones automáticas de configuración HTTP (modo vs status code)
- ADR-002 documentando la decisión arquitectónica del patrón Strategy
- Endpoint `GET /api/events/:id` para obtener detalle de un evento

### Cambiado

- `PATCH /api/events/:id` ahora responde 204 No Content en lugar de 200 OK con envelope
- `HttpResponseInterceptor` refactorizado para usar patrón Strategy en lugar de lógica monolítica
- `@SuccessMessage` ahora aplica explícitamente la política "envelope"
- Documentación HTTP actualizada con las dos políticas de respuesta soportadas

### Mejorado

- Separación de responsabilidades en el interceptor HTTP (coordinador vs estrategias)
- Semántica HTTP más correcta para comandos sin representación
- Extensibilidad para agregar nuevos modos de respuesta en el futuro

## [1.3.0] - 2026-05-05

### Agregado

- Módulo de eventos con CQRS
- Comando `CreateEventCommand` para crear eventos
- Comando `UpdateEventCommand` para actualizar eventos
- Query `FindPaginatedEventsQuery` para listar eventos paginados
- Endpoint `POST /api/events` para crear eventos
- Endpoint `GET /api/events` para listar eventos con paginación
- Endpoint `PATCH /api/events/:id` para actualizar eventos

## [1.2.0] - 2026-05-04

### Agregado

- Convención HTTP uniforme con interceptor global
- Decorador `@SuccessMessage` para mensajes de éxito personalizados
- Exception filter global para normalización de errores
- Utilidades para formateo de errores de validación
- Documentación de contrato HTTP en `docs/05-api/`

## [1.1.0] - 2026-05-03

### Agregado

- Módulo de autenticación con JWT
- Refresh tokens con rotación
- Comando `RegisterUserCommand`
- Comando `LoginCommand`
- Comando `RefreshTokenCommand`
- Query `GetCurrentUserQuery`
- Guards de autenticación: `JwtAuthGuard`
- Strategy `JwtStrategy` para validación de tokens

## [1.0.0] - 2026-05-02

### Agregado

- Configuración inicial del proyecto con NestJS
- Estructura de módulos y convenciones CQRS
- Configuración de TypeORM con migraciones
- Seeders para datos de desarrollo
- Documentación inicial del proyecto
- Entidades de dominio: User, Event, Guest, InvitationGroup, Rsvp
