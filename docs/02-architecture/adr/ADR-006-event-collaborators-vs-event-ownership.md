# ADR-006 — Separación de `event-collaborators` y `event-ownership` en módulos distintos

**Estado:** Aceptado  
**Fecha:** 2026-05-29  
**Autores:** Equipo Evently

---

## Contexto

Al implementar Fase 1 de colaboración B2C, surgieron tres categorías de funcionalidad
relacionadas con el acceso a eventos:

1. **Colaboración**: invitar, aceptar, rechazar y remover colaboradores con roles
2. **Transferencia de ownership**: el dueño actual cede el control a otro usuario
3. **Claim de evento**: un usuario externo reclama la propiedad verificando vía `contact_email`

La pregunta fue: ¿deben vivir juntas en un solo módulo o separarse?

La primera implementación colocó las tres en `event-collaborators`. Al revisar la
arquitectura quedó claro que se estaban mezclando dos responsabilidades semánticamente
distintas en el mismo módulo.

---

## Decisión

Separar en dos módulos con responsabilidades bien definidas:

### `event-collaborators`
Gestiona **quién colabora** en un evento y con qué rol.

- `InviteEventCollaboratorCommand`
- `AcceptEventCollaborationCommand`
- `RejectEventCollaborationCommand`
- `RemoveEventCollaboratorCommand`
- `FindEventCollaboratorsQuery`

**Endpoints:**
- `POST   /events/:id/collaborators`
- `GET    /events/:eventId/collaborators`
- `DELETE /events/:eventId/collaborators/:collaboratorId`
- `POST   /invitations/event/accept`
- `POST   /invitations/event/reject`

### `event-ownership`
Gestiona **quién es dueño** de un evento y los flujos para cambiar esa propiedad.

- `TransferEventOwnershipCommand`
- `RequestEventClaimCommand`
- `VerifyEventClaimCommand`

**Endpoints:**
- `POST /events/:id/transfer`
- `POST /events/:eventId/claim/request`
- `POST /events/:eventId/claim/verify`

---

## Razonamiento

### Diferencia semántica

| Concepto | Resultado | Actor | Entidad afectada |
|----------|-----------|-------|-----------------|
| Colaboración | Acceso compartido; el owner sigue siendo owner | Owner / Co-organizer | `EventCollaboratorEntity` |
| Transfer ownership | El `workspaceId` del evento cambia | Owner actual | `EventEntity.workspaceId` |
| Claim | El `workspaceId` del evento cambia por verificación externa | Usuario externo | `EventEntity.workspaceId` + `EventClaimRequestEntity` |

Transfer y claim comparten la misma consecuencia (cambio de workspace) y la misma
entidad de soporte (`EventClaimRequestEntity`). Colaboración nunca cambia el workspace.

### Precedentes en la industria

GitHub separa explícitamente "repo collaborators" (acceso compartido) de "repo transfer"
(ownership change). Notion distingue "Share / Editors" de "Move to workspace". En ambos
casos son conceptos con UX, flujos y permisos distintos.

### Acoplamiento

`EventClaimRequestEntity` no tiene relación semántica con colaboradores — es una
tabla de tokens de verificación de ownership. Tenerla en `event-collaborators` era
semánticamente incorrecto.

---

## Consecuencias

**Positivas:**
- Cada módulo tiene responsabilidad única y clara
- `EventClaimRequestEntity` vive en el contexto correcto
- Fase 2/3 (ownership history, claim disputes, workspace-level transfers en B2B) tienen
  un hogar natural en `event-ownership`
- Los endpoints reflejan la separación semántica: `/collaborators` vs `/transfer`, `/claim`

**Negativas / trade-offs:**
- Un módulo más en el proyecto (ahora 9 módulos de feature)
- `EventAccessService` se registra como provider en ambos módulos (es un servicio
  stateless sin estado compartido, esto es aceptable)

---

## Alternativas descartadas

**Un solo módulo `event-collaborators`:** descartado por mezclar colaboración
con ownership — dos conceptos que GitHub, Notion y Linear también separan.

**Módulo `event-access` que agrupe todo:** nombre demasiado genérico, no aporta
claridad sobre qué responsabilidad tiene cada feature.

**Mover todo a `events`:** el módulo `events` gestiona el ciclo de vida del evento
(estados, fechas, venue). Agregarle colaboración y ownership lo convertiría en un
módulo con múltiples responsabilidades.

---

## Relación con otros ADRs

- [ADR-005](./ADR-005-workspace-model-b2c-b2b-refactor.md) — modelo Workspace, base para entender qué significa `workspaceId`
  en el contexto de ownership (ADR-003 archivado, supersedido por ADR-005)
- ADR-004 — patrón EventBus para notificaciones y actividad, aplicado en ambos módulos
