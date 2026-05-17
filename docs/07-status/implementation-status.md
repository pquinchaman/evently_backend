# Estado de Implementación

Este documento concentra el estado operativo actual del backend y reemplaza la dispersión previa entre README y documentos estructurales.

## Estado general

- Auth: implementado
- Events: implementado (CRUD + estados del ciclo de vida + scheduling con timezone)
- Invitations: implementado (creación, listado y edición de invitation groups y guests)
- RSVP: pendiente
- Public: pendiente (página pública del evento y RSVP público)

## Endpoints implementados

### Auth

- `POST /api/auth/register` - Registro de usuario (201 envelope)
- `POST /api/auth/login` - Login con JWT (200 envelope)
- `POST /api/auth/refresh` - Refresh token (200 envelope)
- `GET /api/auth/me` - Usuario actual (200 envelope)

### Events

- `POST /api/events` - Crear evento con scheduling y estado draft (201 envelope)
- `GET /api/events` - Listado paginado (200 envelope)
- `GET /api/events/:id` - Detalle de evento (200 envelope)
- `PATCH /api/events/:id` - Actualizar evento y su scheduling (204 no-content)
- `POST /api/events/:id/publish` - Publicar evento (200 envelope)
- `POST /api/events/:id/cancel` - Cancelar evento (200 envelope)
- `POST /api/events/:id/archive` - Archivar evento (200 envelope)

### Invitations

- `POST /api/events/:eventId/invitation-groups` - Crear grupo de invitación con guest contacto y RSVP inicial (201 envelope)
- `GET /api/events/:eventId/invitation-groups` - Listar grupos de invitación del evento con información resumida (200 envelope)
- `PATCH /api/invitation-groups/:id` - Editar alias y capacidad de acompañantes del grupo (200 envelope)
- `PATCH /api/guests/:id` - Editar datos de un invitado nominal (200 envelope)

## Convenciones ya activas en código

- Autenticación JWT con `JwtAuthGuard`
- CQRS con commands y queries separados por módulo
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
- Edición de grupo de invitación: `invitationLabel` y `openCompanionCapacity` (PATCH)
- Edición de invitado nominal: `fullName`, `ageGroup`, `email`, `phone` (PATCH)
- Creación transaccional del guest contacto del grupo (`isGroupContact: true`)
- Creación automática del RSVP inicial en estado `pending`

Documentación MVP:

- [Guest Management MVP](../06-operations/guest-management-mvp.md)

Fuente canónica del módulo:

- [Invitations Module](../04-modules/invitations-module.md)

## Funcionalidad pendiente en Events

- **Eliminación de eventos**: `DELETE /api/events/:id`
- **Dashboard de eventos**: `GET /api/events/:id/dashboard`
- **Restricciones de estado**:
  - Validar que PATCH /events/:id no pueda modificar eventos publicados (excepto campos específicos si se define)
  - Prevenir operaciones en eventos archivados
  - Filtrado de eventos por estado en el listado
- **Visibilidad pública**: Solo eventos published deben ser accesibles vía slug público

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
