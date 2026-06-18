# Plan de Implementación — Deuda técnica (histórico)

> ✅ **Completado 2026-06-14** — Los tres items fueron implementados y verificados en código el 2026-06-17.
> Documento conservado como referencia histórica del razonamiento de diseño.
> Para el estado actual ver [b2b-migration-status.md](./b2b-migration-status.md).

---

## Item 1 — Rate limiting en endpoints públicos

**Prioridad:** Alta (riesgo operativo antes de lanzamiento)
**Estimación:** 1–2 horas
**Alcance:** Solo backend

### Problema

Los endpoints sin autenticación no tienen throttle. Un actor malicioso puede:
- Hacer scraping de la lista de invitados vía `/invite/:code` con códigos secuenciales
- Saturar `/invite/:code/rsvp` con confirmaciones falsas
- Enumerar eventos por token en `/p/event/:token`

### Implementación

**Paso 1 — Instalar el módulo:**

```bash
npm install @nestjs/throttler
```

**Paso 2 — Registrar en `AppModule`:**

```typescript
// app.module.ts
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler'
import { APP_GUARD } from '@nestjs/core'

@Module({
  imports: [
    ThrottlerModule.forRoot([
      { name: 'public', ttl: 60_000, limit: 30 },  // 30 req/min global en rutas públicas
    ]),
    // ...resto de imports
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },  // guard global — los endpoints auth quedan exentos via @SkipThrottle
  ],
})
```

**Paso 3 — Eximir endpoints autenticados:**

Todos los controllers del módulo `auth`, `events`, `workspaces`, `invitations`, `rsvp` y `activity` deben decorarse con `@SkipThrottle()` a nivel de clase o tener la protección JWT que actúa como barrera natural. El guard global aplica solo a lo que no tiene JWT.

Alternativa más quirúrgica: no usar guard global sino decorar explícitamente los tres controllers del módulo `public`:

```typescript
// get-public-invite.controller.ts
@Throttle({ default: { ttl: 60_000, limit: 20 } })
@Controller()
export class GetPublicInviteController { ... }

// submit-public-rsvp.controller.ts
@Throttle({ default: { ttl: 60_000, limit: 10 } })  // más restrictivo — es una escritura
@Controller()
export class SubmitPublicRsvpController { ... }

// get-event-by-share-token.controller.ts
@Throttle({ default: { ttl: 60_000, limit: 30 } })
@Controller()
export class GetEventByShareTokenController { ... }
```

**Archivos a modificar:**
- `evently_backend/package.json` — agregar dependencia
- `evently_backend/src/app.module.ts` — registrar `ThrottlerModule`
- `evently_backend/src/public/http/controllers/get-public-invite.controller.ts`
- `evently_backend/src/public/http/controllers/submit-public-rsvp.controller.ts`
- `evently_backend/src/public/http/controllers/get-event-by-share-token.controller.ts`

---

## Item 2 — Validación de estado en `UpdateEventHandler`

**Prioridad:** Media (integridad de datos)
**Estimación:** 1–2 horas
**Alcance:** Solo backend

### Problema

`UpdateEventHandler.beforeUpdate` delega en `EventAccessService.authorize` para verificar permisos de rol, pero no verifica el estado del evento. Resultado: un actor con rol `CO_ORGANIZER` puede editar un evento `CANCELLED` o `ARCHIVED`, lo que viola las reglas del ciclo de vida.

### Reglas de negocio a aplicar

| Estado del evento | ¿Editable? | Campos editables |
|---|---|---|
| `DRAFT` | Sí | Todos |
| `PUBLISHED` | Sí, con restricciones | Todos excepto `type` |
| `CANCELLED` | No | Ninguno |
| `ARCHIVED` | No | Ninguno |

> Decisión de producto: un evento publicado sigue siendo editable (cambios de venue, horario, descripción son frecuentes). Solo `type` queda bloqueado porque cambia la semántica del evento.

### Implementación

**`update-event.handler.ts` — agregar en `beforeUpdate`:**

```typescript
protected async beforeUpdate(
    existingEntity: EventEntity,
    payload: UpdateEventCommandPayload,
    _entityManager?: EntityManager,
): Promise<void> {
    await this.eventAccessService.authorize({
        userId: payload.updatedById,
        event: existingEntity,
        action: EventAction.EDIT,
        activeWorkspaceId: payload.workspaceId,
    });

    // Validación de estado del ciclo de vida
    if (
        existingEntity.status === EventStatus.CANCELLED ||
        existingEntity.status === EventStatus.ARCHIVED
    ) {
        throw new UnprocessableEntityException(
            `No se puede modificar un evento en estado '${existingEntity.status}'`,
        );
    }

    // Validación de campos restringidos en estado PUBLISHED
    if (existingEntity.status === EventStatus.PUBLISHED && payload.type !== undefined) {
        throw new UnprocessableEntityException(
            'No se puede cambiar el tipo de un evento publicado',
        );
    }
}
```

**Archivos a modificar:**
- `evently_backend/src/events/commands/update-event/update-event.handler.ts`
  - Importar `EventStatus` de `domain/enums/event-status.enum`
  - Importar `UnprocessableEntityException` de `@nestjs/common`
  - Agregar la validación en `beforeUpdate`

**Frontend — no requiere cambios:** `EventDetail.tsx` ya oculta el botón "Editar" cuando el evento está cancelado o archivado mediante `{canEdit && event.status !== EventStatus.ARCHIVED && ...}`. La validación backend es una segunda línea de defensa.

---

## Item 3 — Métricas RSVP en el listado de eventos

**Prioridad:** Media (UX del listado principal)
**Estimación:** 3–5 horas (backend 1–2h, frontend 2–3h)
**Alcance:** Backend + Frontend

### Problema

El `GET /api/events` no devuelve métricas de RSVP. El `EventListItem` no puede mostrar el progreso de confirmaciones porque el dato no llega. Es la única fricción UX real en el flujo B2C básico — el organizador tiene que entrar a cada evento para ver cuántos confirmaron.

### Campos a agregar

```
confirmedCount: number   // invitados con isAttending = true
totalGuests:    number   // total de invitados activos (sin soft-delete)
```

### Backend

**`FindPaginatedEventsHandler` — agregar LEFT JOIN con guests:**

El handler extiende `FindPaginatedEntityHandler`. La forma más limpia es sobreescribir `applyCustomFilters` para agregar el join, o hacer un raw query separado en el handler que enriquezca los resultados.

Opción A — Join en el mismo query (preferida si la paginación lo permite):

```typescript
protected async applyCustomFilters(qb, filters) {
    // ... filtros existentes ...

    // Agregar conteos de invitados via subquery
    qb.leftJoin(
        (subQb) =>
            subQb
                .select('ig.event_id', 'eventId')
                .addSelect('COUNT(g.id)', 'totalGuests')
                .addSelect(
                    "SUM(CASE WHEN g.is_attending = true THEN 1 ELSE 0 END)",
                    'confirmedCount',
                )
                .from('invitation_groups', 'ig')
                .innerJoin('guests', 'g', 'g.invitation_group_id = ig.id AND g.removed_at IS NULL')
                .where('ig.archived_at IS NULL')
                .groupBy('ig.event_id'),
        'rsvp_stats',
        'rsvp_stats."eventId" = event.id',
    )
    .addSelect('COALESCE(rsvp_stats."totalGuests", 0)::int', 'event_totalGuests')
    .addSelect('COALESCE(rsvp_stats."confirmedCount", 0)::int', 'event_confirmedCount')
}
```

Opción B — N+1 controlado: hacer un query de métricas en batch después de la paginación. Menos eficiente pero más simple de implementar sin tocar el handler base.

**`EventListItemResponseDto` — agregar campos:**

```typescript
@Expose()
totalGuests: number;

@Expose()
confirmedCount: number;
```

**`FindOneEventHandler` — también exponer en detalle** (opcional, ya disponible via RSVP overview).

**Archivos backend a modificar:**
- `evently_backend/src/events/queries/find-paginated-events/find-paginated-events.handler.ts`
- `evently_backend/src/events/http/responses/event-list-item.response.dto.ts`

### Frontend

**`types/index.ts` — extender interfaz `Event`:**

```typescript
export interface Event {
  // ...campos existentes...
  totalGuests: number
  confirmedCount: number
}
```

**`EventListItem.tsx` — agregar indicador visual:**

Agregar una segunda fila debajo del título cuando `event.canRsvp && event.totalGuests > 0`:

```tsx
{event.canRsvp && event.totalGuests > 0 && (
  <div className="flex items-center gap-2 mt-1">
    <div className="flex-1 h-1 bg-slate-100 rounded-full overflow-hidden">
      <div
        className="h-full bg-teal-500 rounded-full transition-all"
        style={{ width: `${Math.min(100, Math.round((event.confirmedCount / event.totalGuests) * 100))}%` }}
      />
    </div>
    <span className="text-xs text-slate-400 shrink-0">
      {event.confirmedCount}/{event.totalGuests}
    </span>
  </div>
)}
```

**Archivos frontend a modificar:**
- `evently_frontend/src/types/index.ts` — agregar `totalGuests` y `confirmedCount` a `Event`
- `evently_frontend/src/components/EventListItem.tsx` — agregar barra de progreso
- `evently_frontend/src/pages/WorkspaceDashboard/WorkspaceClientDashboard.tsx` — el tipo `Event` ya se usa; la barra aparece automáticamente si el componente usa `EventListItem`

---

## Checklist de verificación post-implementación

- [x] Rate limiting: `/invite/:code` devuelve 429 al superar el límite
- [x] Rate limiting: `/invite/:code/rsvp` devuelve 429 al superar el límite
- [x] Rate limiting: las rutas autenticadas NO se ven afectadas (guard solo en `PublicModule`)
- [x] Estado: `PATCH /events/:id` con evento cancelado devuelve 422
- [x] Estado: `PATCH /events/:id` con evento archivado devuelve 422
- [x] Estado: `PATCH /events/:id` con evento publicado y `type` en body devuelve 422
- [x] Estado: `PATCH /events/:id` con evento publicado y otros campos funciona correctamente
- [x] Métricas: `GET /events` incluye `confirmedCount` y `totalGuests` en cada item
- [x] Métricas: la barra de progreso aparece en `EventListItem` solo cuando `canRsvp && totalGuests > 0`
- [x] Métricas: el porcentaje es correcto y nunca supera 100%
