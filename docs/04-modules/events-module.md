# Events Module

Este documento es la fuente canónica del módulo de eventos.

## Propósito

El módulo `events` concentra los casos de uso del agregado Event disponibles en el backend.

## Alcance actual

### Endpoints implementados

- `POST /api/events` - Crear evento
- `GET /api/events` - Listado paginado
- `GET /api/events/:id` - Detalle de evento
- `PATCH /api/events/:id` - Actualizar evento
- `POST /api/events/:id/publish` - Publicar evento (transición draft → published)
- `POST /api/events/:id/cancel` - Cancelar evento (transición published → cancelled)
- `POST /api/events/:id/archive` - Archivar evento (transición draft/published/cancelled → archived)
- `POST /api/events/:id/share-link` - Generar o regenerar link de seguimiento compartible con el cliente
- `POST /api/events/:id/move` - Mover evento a otro workspace del actor autenticado

### Estado funcional

- Creación de eventos (con estado draft por defecto)
- Actualización de eventos (edición de propiedades)
- Listado paginado de eventos por usuario autenticado con filtros: `search`, `type`, `canRsvp`, `status`, `period`
- Detalle de evento
- **Scheduling con timezone**: fecha y hora de inicio obligatorias, fin opcional y persistencia en UTC
- **Sistema de estados del ciclo de vida**: draft, published, cancelled, archived
- **Transiciones de estado controladas** con validaciones

## Estructura del módulo

```text
src/events/
├── commands/
├── queries/
├── http/
│   ├── controllers/
│   ├── requests/
│   ├── resolvers/
│   └── responses/
├── services/
├── events.module.ts
└── index.ts
```

## Reglas de negocio activas

1. El acceso es autenticado mediante JWT.
2. El slug del evento debe ser único.
3. La creación y actualización se resuelven mediante commands.
4. El listado se resuelve mediante query paginada.
5. El scheduling del evento se persiste en UTC y conserva la zona horaria IANA original en `timeZone`.
6. Crear un evento requiere `startDate`, `startTime` y `timeZone`.
7. Si `hasEndSchedule` es `true`, entonces `endDate` y `endTime` son obligatorios y el fin debe ser posterior al inicio.
8. Las actualizaciones que modifican scheduling deben enviar una combinación coherente de campos y se validan en `EventSchedulePayloadResolver`.
9. **Días restantes calculados**: Los DTOs de respuesta (`EventListItemResponseDto` y `EventDetailResponseDto`) incluyen el campo `daysRemaining` calculado automáticamente en el backend usando la timezone del evento como referencia única.
10. **Filtros opcionales en listado**: `GET /api/events` acepta `?status=<EventStatus>` para filtrar por estado del ciclo de vida y `?period=upcoming|past` para filtrar por dimensión temporal relativa (upcoming: startsAt > NOW, past: startsAt ≤ NOW). Ambos son combinables con `search`, `type` y `canRsvp`.
11. **Estados del evento**: Los eventos tienen un ciclo de vida controlado:
   - `draft` (por defecto): borrador inicial, editable, no visible públicamente
   - `published`: publicado y visible, información final
   - `cancelled`: evento cancelado, información visible pero marcado como cancelado
   - `archived`: archivado después del evento o cancelación, solo lectura
12. **Transiciones de estado permitidas**:
   - draft → published (mediante `POST /events/:id/publish`)
   - published → cancelled (mediante `POST /events/:id/cancel`)
   - draft/published/cancelled → archived (mediante `POST /events/:id/archive`)
13. Solo el propietario del evento puede realizar transiciones de estado.
14. **Transferencia de workspace** (`POST /events/:id/move`): el evento no puede estar archivado; el workspace destino debe existir, ser diferente al actual y el actor debe ser miembro activo de él. Los colaboradores del evento que no sean miembros activos del workspace destino son revocados (soft-delete) automáticamente.
15. **Viewer en detalle de evento** (`GET /events/:id`): la respuesta incluye el campo `viewer: { role: EventViewerRole, capabilities: { canEdit, canInviteCollaborator, canDelete } }` computado por `EventCapabilitiesService`. El rol se calcula en `EventRoleService`; las capacidades se derivan de la política en `EventCapabilitiesPolicy` según si el actor es owner del workspace, miembro con rol o colaborador directo del evento.

## Convenciones aplicadas

- Request DTO y Response DTO por caso de uso.
- `EventSchedulePayloadResolver` centraliza validación HTTP y composición del payload temporal.
- `date-fns` y `date-fns-tz` se usan como base de conversión entre hora local del evento y UTC.
- **Cálculo de días restantes**: Utilidad `calculateDaysRemaining()` en `scheduling.utils.ts` calcula días de calendario usando la timezone del evento, integrada vía decorador `@Transform` en DTOs de respuesta.
- Declaración local de `EventEntity` en el módulo.
- Uso de CQRS con handlers específicos.
- Serialización paginada en el borde HTTP.

## Backlog inmediato del módulo

- Dashboard de eventos (`GET /api/events/:id/dashboard`)
- Página pública del evento (`GET /public/events/:slug`)
- Tests unitarios e integración del flujo de scheduling con timezone y DST
- Aplicar restricciones de estado:
  - Eventos en draft no deben ser visibles públicamente
  - Eventos publicados deben ser inmutables (solo cancelar o archivar)
  - RSVP solo debe permitirse en eventos publicados (no cancelados ni archivados)

## Referencias

- [Estado de implementación](../07-status/implementation-status.md)
- [CQRS Conventions](../02-architecture/cqrs-conventions.md)
- [Arquitectura de módulos](../02-architecture/module-architecture.md)
