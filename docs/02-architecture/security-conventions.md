# Security Conventions

Este documento define la referencia canónica de los componentes transversales de seguridad HTTP y autorización de dominio.

## Propósito

`shared/security` contiene utilidades reutilizables para proteger endpoints y acceder al usuario autenticado. No contiene los casos de uso de autenticación, que viven en el módulo `auth`.

---

## Componentes principales

### JwtAuthGuard

Protege endpoints que requieren un access token válido.

### CurrentUser

Extrae el usuario autenticado ya validado por el guard.

### AuthenticatedUser

Representa el usuario disponible en el request autenticado. Desde Fase 0 incluye `workspaceId`.

```typescript
interface AuthenticatedUser {
    userId: string;
    email: string;
    fullName: string;
    workspaceId: string;  // workspace activo en el JWT
    sessionId?: string;
}
```

### TokenType

Distingue access tokens y refresh tokens.

---

## Servicios de autorización

### EventAccessService

Centraliza la autorización sobre acciones en eventos. Provee dos métodos según el contexto:

#### `assertOwnership(userWorkspaceId, eventWorkspaceId, action)` — Fase 0

Verificación síncrona y sin DB: compara el `workspaceId` del JWT con el del evento. Usar cuando el workspace ya está resuelto desde el JWT.

```typescript
// En un handler de Fase 0
this.eventAccessService.assertOwnership(
    payload.workspaceId,   // del JWT
    event.workspaceId,     // de la entidad cargada
    EventAction.EDIT,
);
```

#### `assertCan(userId, event, action)` — Fase 1+

Verificación asíncrona con jerarquía completa de roles. Evalúa en orden (primer match gana):

```
1. ¿Es owner del workspace?       → puede todo
2. ¿Tiene rol en el workspace?    → según WorkspaceMemberRole
3. ¿Tiene rol en el evento?       → según EventCollaboratorRole
4. Ninguno                        → ForbiddenException
```

```typescript
// En un handler de Fase 1+
await this.eventAccessService.assertCan(
    payload.userId,
    event,   // Pick<EventEntity, 'id' | 'workspaceId'>
    EventAction.INVITE_COLLABORATOR,
);
```

#### `can(userId, event, action)` — variante booleana

Misma lógica que `assertCan` pero retorna `boolean` en lugar de lanzar excepción. Usar cuando se necesita condicionar lógica sin interrumpir el flujo.

---

### Matriz de permisos — EventAccessService

| Acción | WS Owner | WS Admin | WS Organizer | WS Viewer | WS Client | Event CO_ORGANIZER | Event Viewer | Event Client |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| `VIEW` | ✅ | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ✅ |
| `EDIT` | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ | ❌ |
| `PUBLISH` | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ | ❌ |
| `CANCEL` | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ | ❌ |
| `ARCHIVE` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `MANAGE_GUESTS` | ✅ | ✅ | ✅ | ❌ | ❌ | ✅ | ❌ | ❌ |
| `INVITE_COLLABORATOR` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| `TRANSFER_OWNERSHIP` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |

> **Fuente de verdad:** el código en `EventAccessService.workspaceMemberCan()` y `eventCollaboratorCan()`. Esta tabla es un resumen; en caso de discrepancia prevalece el código.

---

### WorkspaceAccessService

Centraliza la autorización sobre acciones en workspaces.

#### `assertOwnership(userId, workspaceOwnerId, action)` — Fase 0

Verificación síncrona: compara `userId` con `workspace.ownerId`.

> Fase 1+ extenderá este servicio con `assertCan()` y jerarquía de roles de workspace, análoga a `EventAccessService`.

---

---

### WorkspaceCapabilitiesPolicy

Policy estática (`shared/security/policies/workspace-capabilities.policy.ts`) que deriva un objeto `WorkspaceCapabilities` a partir del `WorkspaceMemberRole` del usuario en ese workspace.

```typescript
interface WorkspaceCapabilities {
    canManageMembers: boolean;  // owner + admin
    canManageBilling: boolean;  // owner only
    canManageRoles:   boolean;  // owner only
    canInviteGuests:  boolean;  // owner + admin (alias de canManageMembers hoy)
}
```

Reutiliza `WorkspacePermissionPolicy.memberCan()` para las acciones ya modeladas. Billing y roles son owner-only y se computan directamente por comparación de rol.

### WorkspaceCapabilitiesService

Servicio inyectable (`workspaces/services/workspace-capabilities.service.ts`) que envuelve la policy y maneja el caso de workspaces personales.

```typescript
forUser(workspace: WorkspaceEntity, userId: string): WorkspaceCapabilities
```

- Si `workspace.type === PERSONAL` → retorna `NO_CAPABILITIES` (objeto constante, sin allocate).
- Si el usuario no es miembro → `role = null` → la policy retorna todo en `false`.
- Requiere que la relación `members` esté cargada en la entidad.

**Uso típico (controlador):**

```typescript
const items = workspaces.map((ws) => ({
    ...ws,
    capabilities: this.capabilitiesService.forUser(ws, user.userId),
}));
return this.serializer.serializeCollection(items, WorkspaceResponseDto);
```

---

## Cuándo usar cada método

| Situación | Método |
|---|---|
| Handler de Fase 0, workspace ya conocido desde JWT | `assertOwnership()` |
| Handler de Fase 1+, acción de colaboración o transferencia | `assertCan()` |
| Necesitás un boolean sin lanzar excepción | `can()` |

---

## Reglas

1. Los módulos funcionales consumen `shared/security`, no implementan guards JWT propios salvo necesidad real.
2. La validación criptográfica de tokens vive en `auth`.
3. Los endpoints protegidos aceptan solo access tokens.
4. `shared/security` no debe incorporar lógica de negocio de login o refresh.
5. `assertOwnership` nunca hace consultas a DB — si necesitás consultar roles, usá `assertCan`.

---

## Referencias

- [Auth Module](../04-modules/auth-module.md)
- [Workspace Model](../03-domain/workspace-model.md)
- [Arquitectura de módulos](./module-architecture.md)
- [ADR-005 — Modelo Workspace](./adr/ADR-005-workspace-model-b2c-b2b-refactor.md)
