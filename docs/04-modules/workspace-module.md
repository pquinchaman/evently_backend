# Workspace Module

El módulo de workspaces gestiona los espacios de trabajo de equipo: creación, membresía, permisos y analítica. Todos los endpoints requieren autenticación JWT. Los endpoints de gestión de equipo y analítica están restringidos a owner y admin (`WorkspaceAction.MANAGE_MEMBERS`).

**Módulo:** `src/workspaces/workspaces.module.ts`

---

## Endpoints de workspace

### GET /workspaces/mine
Devuelve todos los workspaces a los que pertenece el usuario autenticado.

### POST /workspaces
Crea un workspace de equipo. Solo disponible si el usuario no tiene ya un workspace de equipo activo.

### GET /workspaces/:id
Devuelve el detalle del workspace incluyendo `viewer: { role, capabilities }` del usuario autenticado. `role` es el `WorkspaceMemberRole` del actor (null si workspace personal). `capabilities` incluye `canManageMembers`, `canManageBilling`, etc.

### POST /workspaces/:id/switch
Cambia el workspace activo del usuario. Emite nuevos tokens JWT con el `workspaceId` actualizado.

### PATCH /workspaces/:id
Actualiza nombre y/o `contactEmail` del workspace. Solo owner.

### DELETE /workspaces/:id
Elimina el workspace. Solo owner.

---

## Endpoints de membresía

### GET /workspaces/:id/members
Devuelve la lista de miembros activos e invitaciones pendientes del workspace. Acceso: owner o admin (`WorkspaceAction.VIEW` validado vía `WorkspaceAccessService`).

### POST /workspaces/:id/members
Invita un usuario por email con un rol asignado. Envía email de invitación. Acceso: `MANAGE_MEMBERS`.

### PATCH /workspaces/:id/members/:memberId
Actualiza el rol de un miembro. No puede cambiar el rol del owner. Acceso: `MANAGE_MEMBERS`.

### DELETE /workspaces/:id/members/:memberId
Elimina un miembro del workspace. Acceso: `MANAGE_MEMBERS`. Un administrador no puede remover a otro administrador (retorna 403).

Acepta un body opcional con el campo `strategy` (`RemoveWorkspaceMemberStrategy`) que determina qué hacer con los eventos del miembro en el workspace:

| Valor | Comportamiento |
|---|---|
| `keep_as_is` *(default)* | El miembro pierde acceso; sus eventos permanecen sin cambios |
| `reassign_to_owner` | Los eventos del miembro (`created_by_id = member.userId`) se reasignan al owner del workspace |

Si no se envía `strategy`, el default es `keep_as_is`.

### DELETE /workspaces/:id/invitations/:invitationId
Cancela una invitación pendiente. Acceso: `MANAGE_MEMBERS`.

### POST /workspaces/:id/invitations/:invitationId/resend
Reenvía el email de invitación. Acceso: `MANAGE_MEMBERS`.

---

## GET /workspaces/:id/dashboard

Panel de control del workspace de equipo. Agrega métricas de eventos, RSVP, estado del equipo y actividad por organizador.

**Acceso:** cualquier miembro del workspace.  
**Handler:** `FindWorkspaceDashboardHandler`

**Respuesta:**
```typescript
{
  eventCounts: {
    draft: number
    published: number
    cancelled: number
    archived: number
    total: number
  }
  upcomingEvents: UpcomingEventItem[]        // próximos 5 eventos publicados
  totalConfirmedRsvps: number
  memberStats: {
    total: number      // active + pending
    active: number     // filas en workspace_members (sin deleted_at)
    pending: number    // filas en workspace_member_invitations con status = 'pending'
  }
  stats: WorkspaceDashboardStats             // confirmationRate global, confirmedThisMonth, etc.
  events: WorkspaceDashboardEventItem[]      // todos los eventos con métricas de RSVP
  eventsByOrganizer: OrganizerEventCount[]   // por miembro activo del workspace
}
```

**`OrganizerEventCount`:**
```typescript
{
  userId: string
  fullName: string
  role: WorkspaceMemberRole
  eventCount: number          // eventos donde es created_by_id O aparece en event_collaborators
  confirmationRate: number | null   // promedio sobre sus eventos con canRsvp y al menos 1 invitado
}
```

**Lógica de `eventCount`:** un evento cuenta si `e.created_by_id = wm.user_id OR EXISTS (SELECT 1 FROM event_collaborators ec WHERE ec.event_id = e.id AND ec.user_id = wm.user_id)`. Excluye eventos archivados.

**Lógica de `memberStats`:** `workspace_members` no tiene columna `status` — cada fila es un miembro activo. Las invitaciones pendientes viven en `workspace_member_invitations`.

---

## GET /workspaces/:id/reports

Analítica histórica del workspace para owners y admins. Ejecuta 7 queries en paralelo.

**Acceso:** `WorkspaceAction.MANAGE_MEMBERS` (owner + admin).  
**Handler:** `FindWorkspaceReportsHandler`

**Respuesta:**
```typescript
{
  usageMetrics: {
    totalEvents: number             // histórico completo incluyendo archivados
    totalGuests: number             // invitados únicos registrados en todos los eventos
    topEventType: EventType | null  // tipo con más eventos
    topEventTypeCount: number
  }
  activityByMonth: MonthlyActivity[]          // siempre 12 elementos (últimos 12 meses)
  guestActivityByMonth: GuestMonthlyActivity[] // siempre 12 elementos (últimos 12 meses)
  confirmationRate: {
    overall: number           // tasa global histórica (redondeada a entero)
    lastMonth: number | null  // tasa del mes calendario anterior; null si no hubo RSVPs
    delta: number | null      // overall - lastMonth en puntos porcentuales
  }
  organizerStats: OrganizerReportStat[]      // miembros del workspace
  collaboratorStats: CollaboratorStat[]      // personas en event_collaborators sin membresía
}
```

**`MonthlyActivity`:**
```typescript
{ month: string; created: number; completed: number }
// month: 'YYYY-MM'
// completed: eventos cuyo starts_at < NOW() (en el pasado)
// meses sin actividad se rellenan con 0 (no depende del dato en BD)
```

**`GuestMonthlyActivity`:**
```typescript
{ month: string; registered: number; confirmed: number }
// month: 'YYYY-MM'
// registered: guests creados ese mes en eventos con canRsvp=1 del workspace
// confirmed: de esos guests, cuántos tienen is_attending=1
// meses sin actividad se rellenan con 0
```

**`OrganizerReportStat`:**
```typescript
{
  userId: string
  fullName: string
  role: WorkspaceMemberRole
  groupsCreated: number        // invitation groups creados por este miembro (histórico completo)
  guestsRegistered: number     // guests en esos grupos (excluye removidos)
  guestsConfirmed: number      // guests con is_attending=1 en esos grupos
  confirmationRate: number | null
}
```

**`CollaboratorStat`:**
```typescript
{
  userId: string
  fullName: string
  groupsCreated: number        // invitation groups creados en eventos donde es collaborator
  guestsRegistered: number     // guests en esos grupos (excluye removidos)
  guestsConfirmed: number      // guests con is_attending=1 en esos grupos
  confirmationRate: number | null
}
```

**Nota sobre `collaboratorStats`:** filtra usando `NOT EXISTS` (no `NOT IN`) para evitar el comportamiento incorrecto de SQL cuando `workspace_members.user_id` contiene NULLs. Personas en `event_collaborators` que ya fueron agregadas al workspace no aparecen en esta lista.

**Diferencia `organizerStats` vs `collaboratorStats`:**

| | `organizerStats` | `collaboratorStats` |
|---|---|---|
| Fuente | `workspace_members` | `event_collaborators` |
| Membresía | Tienen rol en el workspace | No tienen membresía |
| Eventos contados | `created_by_id` OR `event_collaborators` | Solo `event_collaborators` |
| Incluye archivados | Sí | Sí |

---

## Permisos

La política de permisos está definida en `workspace-permission.policy.ts`:

| Acción | Owner | Admin | Organizer | Viewer | Client |
|--------|-------|-------|-----------|--------|--------|
| `MANAGE_MEMBERS` | ✓ | ✓ | — | — | — |
| `MANAGE_BILLING` | ✓ | — | — | — | — |
| `MANAGE_ROLES` | ✓ | ✓ | — | — | — |
| `INVITE_GUESTS` | ✓ | ✓ | ✓ | — | — |

---

## Estructura de archivos

```
workspaces/
├── workspaces.module.ts
├── domain/
│   ├── enums/
│   │   ├── workspace-member-role.enum.ts
│   │   └── workspace-action.enum.ts
│   └── policies/
│       └── workspace-permission.policy.ts
├── http/
│   └── controllers/
│       ├── get-workspace.controller.ts
│       ├── get-workspace-dashboard.controller.ts
│       ├── get-workspace-reports.controller.ts
│       ├── get-workspace-members.controller.ts
│       └── ...
└── queries/
    ├── find-workspace-dashboard/
    │   ├── find-workspace-dashboard.query.ts
    │   ├── find-workspace-dashboard.handler.ts
    │   └── find-workspace-dashboard.result.ts
    └── find-workspace-reports/
        ├── find-workspace-reports.query.ts
        ├── find-workspace-reports.handler.ts
        └── find-workspace-reports.result.ts
```
