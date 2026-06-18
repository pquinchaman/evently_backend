# Estado de Implementación

Este documento concentra el estado operativo actual del backend y reemplaza la dispersión previa entre README y documentos estructurales.

## Estado general

- Auth: implementado (registro crea workspace personal; JWT incluye `workspaceId`)
- Workspaces: implementado (modelo de datos, entidades, servicios de autorización, integración en auth; endpoints HTTP de gestión de workspace, miembros e invitaciones; capabilities por usuario en `GET /workspaces/mine`)
- Events: implementado (CRUD + estados del ciclo de vida + scheduling con timezone + filtros status/period; ownership vía `workspace_id`)
- Invitations: implementado (creación, listado y edición de invitation groups y guests)
- RSVP: implementado (overview con conteos, detalle por evento, registro de asistencia del organizador)
- Public: implementado (consulta de invitación por código y confirmación pública de RSVP sin autenticación; consulta pública del estado del evento por token de seguimiento)
- Activity Timeline: implementado (bitácora cronológica de actividad por evento con 12 acciones registrables y endpoint de lectura paginado por cursor)

## Endpoints implementados

### Auth

- `POST /api/auth/register` - Registro de usuario; crea usuario + workspace personal + workspace_member en una transacción (201 envelope)
- `POST /api/auth/login` - Login con JWT; incluye `workspaceId` del workspace personal en el access token (200 envelope)
- `POST /api/auth/refresh` - Refresh token; incluye `workspaceId` en el nuevo access token (200 envelope)
- `GET /api/auth/me` - Usuario actual (200 envelope)
- `POST /api/auth/change-password` - Cambio de contraseña autenticado; valida contraseña actual, rechaza si nueva es igual a la actual (200 envelope)
- `PATCH /api/auth/profile` - Actualizar nombre y apellido del usuario autenticado; computa `fullName` automáticamente; retorna usuario actualizado (200 envelope)

### Events

- `POST /api/events` - Crear evento con scheduling y estado draft (201 envelope)
- `GET /api/events` - Listado paginado con filtros: `search`, `type`, `canRsvp`, `status`, `period` (200 envelope)
- `GET /api/events/:id` - Detalle de evento (200 envelope)
- `PATCH /api/events/:id` - Actualizar evento y su scheduling (204 no-content)
- `POST /api/events/:id/publish` - Publicar evento (200 envelope)
- `POST /api/events/:id/cancel` - Cancelar evento (200 envelope)
- `POST /api/events/:id/archive` - Archivar evento (200 envelope)
- `POST /api/events/:id/share-link` - Generar o regenerar link de seguimiento del evento; acepta `organizerMessage` opcional (max 500 chars); retorna `{ token, url }` (200 envelope)
- `DELETE /api/events/:id` - Eliminar permanentemente un evento; solo el owner puede hacerlo y únicamente cuando el evento está en estado DRAFT; elimina en cascada grupos, invitados, RSVPs, actividades y share links (204 no-content)

### Invitations

- `POST /api/events/:eventId/invitation-groups` - Crear grupo de invitación con guest contacto y RSVP inicial (201 envelope)
- `GET /api/events/:eventId/invitation-groups` - Listar grupos de invitación del evento con información resumida (200 envelope)
- `PATCH /api/invitation-groups/:id` - Editar alias y capacidad de acompañantes del grupo (200 envelope)
- `PATCH /api/guests/:id` - Editar datos de un invitado nominal (200 envelope)
- `PATCH /api/guests/:id/promote` - Promover invitado a contacto principal del grupo (200 envelope)
- `PATCH /api/guests/:id/attendance` - Registrar asistencia del invitado (`isAttending: boolean | null`) (200 envelope)

### RSVP

- `GET /api/rsvp/overview` - Resumen agregado cross-event: conteos de asistencia por evento (`totalGuests`, `confirmedGuests`, `declinedGuests`, `pendingGuests`, `confirmationRate`) (200 envelope)
- `GET /api/rsvp/overview/:eventId` - Detalle de RSVP de un evento: grupos activos con guests y estado de RSVP por grupo (200 envelope)

### Public (sin autenticación)

- `GET /api/public/invite/:invitationCode` - Consulta de invitación pública por código único; valida evento publicado y RSVP habilitado (200 envelope)
- `POST /api/public/invite/:invitationCode/rsvp` - Confirmación o rechazo de asistencia desde el flujo del invitado; upsert de RsvpEntity y actualización de isAttending por guest (200 envelope)
- `GET /p/event/:token` - Consulta pública del estado del evento por token de seguimiento (sin autenticación); retorna título, fechas, venue, estado, conteos de RSVP (`confirmedRsvpCount`, `pendingGroupCount`, `declinedGroupCount`), datos del workspace (`workspaceName`, `workspaceLogoUrl`) y `organizerMessage`; token inválido/revocado → 404 (200 envelope)

### Workspaces

- `GET /api/workspaces/mine` — lista todos los workspaces del usuario autenticado; cada item incluye `capabilities` con permisos efectivos del usuario en ese workspace (200 envelope)
- `POST /api/workspaces` — crear workspace de equipo (201 envelope)
- `PATCH /api/workspaces/:id` — actualizar nombre/datos del workspace (200 envelope)
- `DELETE /api/workspaces/:id` — eliminar workspace de equipo (solo owner); reasigna eventos al workspace personal del owner antes de eliminar para evitar huérfanos (204 no-content)
- `GET /api/workspaces/:id/members` — listar miembros del workspace con estado (active/pending) (200 envelope)
- `POST /api/workspaces/:id/members/invite` — invitar miembro por email con rol (201 envelope)
- `PATCH /api/workspaces/:id/members/:memberId/role` — actualizar rol de un miembro (200 envelope)
- `DELETE /api/workspaces/:id/members/:memberId` — remover miembro o cancelar invitación (204 no-content)
- `GET /api/workspaces/:id/dashboard` — resumen ejecutivo del workspace con conteo de eventos, próximos eventos y RSVPs (200 envelope)

### Activity Timeline

- `GET /api/events/:eventId/timeline` - Bitácora cronológica de actividad del evento. Paginado por cursor opaco (`?cursor=...&limit=20`, max `100`), orden `created_at DESC, id DESC`. Sólo el `ownerId` del evento puede leerlo (404/403). Cursor inválido → primera página (200 envelope)

## Convenciones ya activas en código

- Autenticación JWT con `JwtAuthGuard`
- CQRS con commands y queries separados por módulo
- **Control de acceso RBAC estático**: `EventAccessService` y `WorkspaceAccessService` exponen `authorize(params)` y `can(params)` con payload object (`EventAccessParams`, `WorkspaceAccessParams`). Las políticas de permisos (`EventPermissionPolicy`, `WorkspacePermissionPolicy`) usan matrices `Record<Role, Action[]>` en lugar de switch/case. Ver ADR-009 para el modelo completo y la hoja de ruta hacia RBAC dinámico.
- **Capabilities por workspace**: `WorkspaceCapabilitiesPolicy` deriva `WorkspaceCapabilities` del `WorkspaceMemberRole`. `WorkspaceCapabilitiesService` short-circuits en workspaces personales (`NO_CAPABILITIES`) y delega a la policy. Expuesto en `GET /workspaces/mine` para que el frontend adapte la UI sin lógica de rol.
- Respuestas HTTP con dos políticas:
  - **Envelope** (por defecto): `ApiSuccessResponse` con data, message, timestamp
  - **No Content**: 204 sin body para comandos sin representación
- Patrón Strategy para respuestas HTTP exitosas
- Paginación para listado de eventos
- Refresh tokens con rotación
- Validaciones automáticas de configuración HTTP
- `EventSchedulePayloadResolver` para centralizar validación y normalización temporal en Events
- Persistencia temporal en UTC con conservación de `timeZone` IANA por evento
- Conversión de timezone basada en `date-fns` y `date-fns-tz`
- **Cálculo de días restantes**: Campo `daysRemaining` calculado automáticamente en DTOs de respuesta usando timezone del evento
- Campo `isAttending: boolean | null` en `GuestEntity` y `GuestResponseDto` para registrar intención de asistencia del invitado

## Contrato vigente de scheduling en Events

- `POST /api/events` requiere `startDate`, `startTime` y `timeZone`
- `hasEndSchedule` habilita fin opcional mediante `endDate` y `endTime`
- El backend responde con `startsAt`, `endsAt` y `timeZone` como representación canónica del scheduling
- El scheduling se valida en el borde HTTP y se persiste en UTC para consistencia transversal
- **Desde v2.1.0**: Los DTOs de respuesta incluyen `daysRemaining` (número entero de días de calendario hasta el evento, calculado en timezone del evento)

## Modelo de dominio vigente para invitaciones

El modelo vigente documentado hoy es:

- `Event` 1:N `InvitationGroup`
- `InvitationGroup` 1:N `Guest`
- `InvitationGroup` 1:1 `Rsvp`

Implementación activa hoy en código:

- Creación autenticada de grupos de invitación por evento (POST)
- Listado de grupos de invitación por evento (GET)
- Edición de grupo de invitación: `label` y `companionLimit` (PATCH)
- Edición de invitado nominal: `fullName`, `ageGroup`, `email`, `phone` (PATCH)
- Creación transaccional del guest contacto del grupo (`isGroupContact: true`)
- Creación automática del RSVP inicial en estado `pending`

Documentación MVP:

- [Guest Management MVP](../06-operations/guest-management-mvp.md)

Fuente canónica del módulo:

- [Invitations Module](../04-modules/invitations-module.md)

## Funcionalidad pendiente en Events

- **Dashboard de eventos**: descartado como pantalla/endpoint dedicado. El 80% del valor ya lo cubre la combinación `EventDetail` + `Confirmaciones` + `EventTimeline`. El único dato genuinamente ausente es un gráfico de progreso temporal de RSVPs (eje X = tiempo, eje Y = confirmados acumulados); si se construye, vivirá como una card adicional dentro de `EventDetail` usando datos de `get-rsvp-event-detail`, sin ruta ni endpoint nuevo.
- **Restricciones de estado en `UpdateEventHandler`**: `beforeUpdate` valida permisos de rol pero no valida el estado del evento. Un actor con permiso `EDIT` puede modificar un evento `PUBLISHED`, `CANCELLED` o `ARCHIVED`. Ver plan en [pending-implementation-plan.md](./pending-implementation-plan.md).
- **Métricas RSVP en listado**: `EventListItemResponseDto` no incluye `confirmedCount`/`totalGuests`. `FindPaginatedEventsHandler` no hace join con invitados/RSVPs. Ver plan en [pending-implementation-plan.md](./pending-implementation-plan.md).
- **Visibilidad pública**: Solo eventos published deben ser accesibles vía slug público.

## Funcionalidad pendiente en RSVP / Public

- **Tests de integración** del flujo completo de RSVP público
- **Rate limiting** en endpoints del módulo `public` (`/p/event/:token`, `/invite/:code`, `/invite/:code/rsvp`) — sin throttle actualmente. Ver plan en [pending-implementation-plan.md](./pending-implementation-plan.md).

## Riesgos documentales identificados

1. Algunos documentos antiguos todavía mezclan estado actual con backlog futuro.
2. Existen temas transversales documentados tanto en módulos como en `shared/`.
3. El índice principal del proyecto todavía estaba en el README del backend.

## Criterio de actualización

Este documento debe actualizarse cuando ocurra cualquiera de estos cambios:

1. Se agregue o elimine un endpoint público del backend.
2. Cambie el estado de implementación de un módulo.
3. Se vuelva canónica una nueva sección dentro de `docs/`.

## Referencias

- [Índice de documentación](../README.md)
- [README del backend](../../README.md)
- [Arquitectura de módulos](../02-architecture/module-architecture.md)
- [Estructura del proyecto](../02-architecture/project-structure.md)

## Funcionalidades Futuras

### Eventos

- Cobertura automatizada del scheduling con casos de timezone y DST.
- Soporte para horarios recurrentes y excepciones en eventos.
