# Dashboard Module

El módulo de dashboard expone endpoints de solo lectura que agregan datos de eventos, invitados y RSVPs para el panel de análisis del organizador. Todos los endpoints requieren autenticación JWT y filtran por el `workspace_id` del JWT del usuario autenticado.

> **Nota:** Este módulo provee análisis histórico y tendencias per-organizador. El resumen ejecutivo del workspace (conteo de eventos, próximos eventos y RSVPs) vive en [`GET /workspaces/:id/dashboard`](./workspace-module.md), que es el punto de entrada principal del panel B2B.

**Módulo:** `src/dashboard/dashboard.module.ts`

---

## Endpoints

### GET /dashboard

Devuelve el estado general del organizador: estadísticas globales, próximo evento, y lista completa de eventos con sus métricas.

**Handler:** `GetDashboardHandler`

**Respuesta:**
```typescript
{
  stats: {
    totalEvents: number
    upcomingEvents: number
    totalGuests: number         // solo eventos con canRsvp
    confirmedGuests: number
    declinedGuests: number
    pendingGuests: number
    confirmationRate: number    // porcentaje redondeado
    confirmedThisMonth: number  // RSVPs confirmados desde el día 1 del mes en curso
  },
  nextEvent: DashboardEventItem | null,
  events: DashboardEventItem[]
}
```

**DashboardEventItem:**
```typescript
{
  eventId, eventTitle, type, eventStartsAt, eventTimeZone,
  eventVenueName, status, canRsvp, totalGuests,
  confirmedGuests, declinedGuests, pendingGuests,  // null si !canRsvp
  confirmationRate,   // null si !canRsvp o totalGuests=0
  adultsCount,        // suma de guests con ageGroup='adult'
  childrenCount,      // suma de guests con ageGroup='child'
  confirmedOpenCompanions  // suma de rsvp.confirmedCompanions por grupo
}
```

**Fuente de `confirmedThisMonth`:** tabla `rsvps` con `status = 'confirmed'` y `confirmedAt >= inicio del mes`. Mide los grupos que confirmaron por el formulario público, no cambios manuales del organizador.

**Consulta principal:** Un único `QueryBuilder` sobre `EventEntity` con `LEFT JOIN` a `invitationGroups → guests` y `invitationGroups → rsvp`. Usa `SUM(CASE WHEN ...)` para todos los contadores. Excluye eventos con `status = 'archived'`.

---

### GET /dashboard/trends

Devuelve 30 puntos (uno por día) con el número de RSVPs confirmados cada día en los últimos 30 días.

**Handler:** `GetDashboardTrendsHandler`

**Pregunta que responde:** _¿Cuántos grupos confirmaron vía RSVP público en cada uno de los últimos 30 días?_

**Respuesta:**
```typescript
[{ date: "2026-04-21", count: 3 }, ...]  // siempre 30 elementos, count=0 si no hay datos
```

**Fuente:** `rsvps.confirmedAt` con `status = 'confirmed'`. Los días sin datos se rellenan con 0 en el handler. No requiere migración.

---

### GET /dashboard/response-speed

Calcula cuántos días tardan en promedio los invitados en responder desde que se crea el grupo de invitación hasta que confirman el RSVP.

**Handler:** `GetDashboardResponseSpeedHandler`

**Pregunta que responde:** _¿Mis invitados responden rápido? ¿Qué evento tiene la respuesta más lenta?_

**Respuesta:**
```typescript
{
  globalAvgDays: number,   // promedio de promedios por evento, redondeado a 1 decimal
  perEvent: [
    { eventId, eventTitle, avgDays }  // ordenado por avgDays ASC
  ]
}
```

**Cálculo:** `AVG(DATEDIFF(rsvp.confirmedAt, group.createdAt))` agrupado por evento. Solo incluye RSVPs con `status = 'confirmed'` y `confirmedAt IS NOT NULL`.

---

### GET /dashboard/weekday-activity

Devuelve 7 puntos (Lun–Dom) con el número acumulado de RSVPs confirmados por día de la semana, en toda la historia del organizador.

**Handler:** `GetDashboardWeekdayActivityHandler`

**Pregunta que responde:** _¿Qué días de la semana suelen responder más mis invitados?_

**Respuesta:**
```typescript
[
  { day: 0, count: 12 },  // Lunes
  { day: 1, count: 8 },   // Martes
  // ...
  { day: 6, count: 5 },   // Domingo
]
```

**Mapeo de días:** MySQL `DAYOFWEEK()` retorna 1=Domingo…7=Sábado. El handler convierte a índice lunes-base con `(mysqlDay + 5) % 7`. Los días sin actividad se incluyen con `count: 0`.

---

### GET /dashboard/guest-growth

Devuelve 30 puntos (uno por día) con el número de invitados creados cada día en los últimos 30 días.

**Handler:** `GetDashboardGuestGrowthHandler`

**Pregunta que responde:** _¿Cuándo cargo invitados con más frecuencia? ¿Hay picos de actividad del organizador?_

**Respuesta:**
```typescript
[{ date: "2026-04-21", count: 5 }, ...]  // siempre 30 elementos, count=0 si no hay datos
```

**Fuente:** `guests.createdAt` agrupado por fecha. Excluye guests con `removedAt IS NOT NULL` y eventos archivados. Requiere `GuestEntity` en el módulo.

---

## Estructura de archivos

```
dashboard/
├── dashboard.module.ts
├── http/
│   ├── controllers/
│   │   ├── get-dashboard.controller.ts
│   │   ├── get-dashboard-trends.controller.ts
│   │   ├── get-dashboard-response-speed.controller.ts
│   │   ├── get-dashboard-weekday-activity.controller.ts
│   │   └── get-dashboard-guest-growth.controller.ts
│   └── responses/
│       ├── dashboard.response.dto.ts
│       ├── dashboard-trends.response.dto.ts
│       ├── dashboard-response-speed.response.dto.ts
│       ├── dashboard-weekday-activity.response.dto.ts
│       └── dashboard-guest-growth.response.dto.ts
└── queries/
    ├── get-dashboard/
    ├── get-dashboard-trends/
    ├── get-dashboard-response-speed/
    ├── get-dashboard-weekday-activity/
    └── get-dashboard-guest-growth/
```

## Entidades requeridas

| Entidad | Uso |
|---------|-----|
| `EventEntity` | Filtrado por `workspace_id` (del JWT), joins a grupos |
| `RsvpEntity` | Trends, response-speed, weekday-activity, confirmedThisMonth |
| `GuestEntity` | guest-growth, adultsCount, childrenCount |
