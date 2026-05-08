# Estado de Implementación

Este documento concentra el estado operativo actual del backend y reemplaza la dispersión previa entre README y documentos estructurales.

## Estado general

- Auth: implementado
- Events: implementado (CRUD + estados del ciclo de vida)
- Guests: pendiente
- RSVP: pendiente
- Public: pendiente (página pública del evento y RSVP público)

## Endpoints implementados

### Auth

- `POST /api/auth/register` - Registro de usuario (201 envelope)
- `POST /api/auth/login` - Login con JWT (200 envelope)
- `POST /api/auth/refresh` - Refresh token (200 envelope)
- `GET /api/auth/me` - Usuario actual (200 envelope)

### Events

- `POST /api/events` - Crear evento con estado draft (201 envelope)
- `GET /api/events` - Listado paginado (200 envelope)
- `GET /api/events/:id` - Detalle de evento (200 envelope)
- `PATCH /api/events/:id` - Actualizar evento (204 no-content)
- `POST /api/events/:id/publish` - Publicar evento (200 envelope)
- `POST /api/events/:id/cancel` - Cancelar evento (200 envelope)
- `POST /api/events/:id/archive` - Archivar evento (200 envelope)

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

## Modelo de dominio vigente para invitados

El modelo vigente documentado hoy es:

- `Event` 1:N `InvitationGroup`
- `InvitationGroup` 1:N `Guest`
- `InvitationGroup` 1:1 `Rsvp`

Fuente canónica actual:

- [Guest Management Domain](../03-domain/guest-management-domain.md)

## Próximos módulos previstos

- Guest Groups / Invitation Groups
- Guests
- RSVP administrativo
- Public event page (con restricción de solo eventos publicados)
- Public RSVP (solo para eventos publicados, no cancelados ni archivados)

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

- Modelado de zonas horarias para soportar eventos en múltiples regiones.
- Centralización de cálculos de fechas en el backend para garantizar consistencia entre clientes.
- Soporte para horarios recurrentes y excepciones en eventos.
