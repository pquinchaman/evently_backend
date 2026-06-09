# ADR-009 — Modelo de permisos RBAC estático con matriz por rol

**Estado:** Aceptado  
**Fecha:** 2026-06-01  
**Autores:** Equipo Evently

---

## Contexto

El sistema de control de acceso de Evently tiene dos dimensiones de rol:

- **WorkspaceMemberRole**: `OWNER`, `ADMIN`, `ORGANIZER`, `VIEWER`, `CLIENT`
- **EventCollaboratorRole**: `CO_ORGANIZER`, `VIEWER`, `CLIENT`

Y dos conjuntos de acciones:

- **EventAction**: `VIEW`, `EDIT`, `PUBLISH`, `CANCEL`, `ARCHIVE`, `MANAGE_GUESTS`, `INVITE_COLLABORATOR`, `SHARE_EVENT`, `TRANSFER_OWNERSHIP`
- **WorkspaceAction**: `VIEW`, `MANAGE_MEMBERS`, `MANAGE_EVENTS`, `UPDATE_SETTINGS`, `DELETE`

La implementación original usaba `switch/case` en las clases policy para mapear rol → acciones permitidas.
El problema: agregar un rol o una acción requería modificar múltiples ramas del switch, y la relación
completa rol → permisos no era visible en ningún lugar sin leer todo el switch.

---

## Decisión

Reemplazar el `switch/case` por una **matriz de permisos estática** (`Record<Role, Action[]>`)
en cada policy class. La lógica de evaluación queda reducida a una búsqueda en la matriz.

### Resultado actual

**`EventPermissionPolicy`**

| Rol (WorkspaceMember) | Acciones permitidas sobre eventos |
|---|---|
| OWNER | todas |
| ADMIN | VIEW, EDIT, PUBLISH, CANCEL, ARCHIVE, MANAGE_GUESTS, INVITE_COLLABORATOR, SHARE_EVENT |
| ORGANIZER | VIEW, EDIT, PUBLISH, CANCEL, MANAGE_GUESTS |
| VIEWER | VIEW |
| CLIENT | — |

| Rol (EventCollaborator) | Acciones permitidas sobre eventos |
|---|---|
| CO_ORGANIZER | VIEW, EDIT, PUBLISH, CANCEL, MANAGE_GUESTS |
| VIEWER | VIEW |
| CLIENT | VIEW |

**`WorkspacePermissionPolicy`**

| Rol (WorkspaceMember) | Acciones permitidas sobre workspace |
|---|---|
| OWNER | todas |
| ADMIN | VIEW, MANAGE_MEMBERS, MANAGE_EVENTS, UPDATE_SETTINGS |
| ORGANIZER | VIEW, MANAGE_EVENTS |
| VIEWER | VIEW |
| CLIENT | VIEW |

---

## Cómo extender el modelo actual

### Agregar una acción nueva
1. Agregar el valor al enum correspondiente (`EventAction` o `WorkspaceAction`).
2. En la matriz, añadirla a las filas de los roles que deben tenerla.
3. Nada más cambia — los callers (`EventAccessService`, `WorkspaceAccessService`) no se tocan.

### Agregar un rol nuevo
1. Agregar el valor al enum de rol correspondiente.
2. Añadir una entrada en la/s matrices que correspondan con las acciones permitidas.
3. TypeScript fuerza la exhaustividad: si el `Record<Role, Action[]>` no cubre el nuevo rol,
   el compilador falla — no es posible olvidarse de una política.

---

## Cuándo este modelo deja de ser suficiente

Este modelo es **RBAC estático**: los permisos están en código y son los mismos para todos los workspaces.
Hay dos señales concretas que indican que hay que evolucionar:

### Señal 1 — B2B: organizaciones quieren personalizar permisos por rol

Cuando un cliente enterprise quiera que en su organización el rol ORGANIZER **no** pueda publicar
eventos sin aprobación, o que el rol VIEWER sí pueda exportar datos, la matriz estática no alcanza.

**Evolución:** tabla `role_permissions(workspace_id, role, action, granted: boolean)`.
Las policies dejan de leer la matriz en memoria y consultan esa tabla.
Los callers (`EventAccessService`, `WorkspaceAccessService`) no cambian — solo cambia el interior de la policy.

### Señal 2 — Roles custom por workspace

Cuando un workspace quiera definir sus propios roles (ej: "Fotógrafo", "Coordinador de catering")
con permisos a medida, el enum de roles deja de ser el eje del modelo.

**Evolución:** tabla `roles(id, workspace_id, name)` + tabla `role_permissions(role_id, action, granted)`.
El enum se convierte en una lista de roles predefinidos (defaults), los workspaces pueden crear más.
Este cambio requiere también un panel de administración de roles en el frontend.

---

## Por qué no hacer RBAC dinámico ahora

- Hoy Evently es B2C: un workspace = un usuario propietario. No hay razón para que los permisos
  varíen entre workspaces.
- Agregar una tabla de permisos implica migraciones, cache de permisos (para no hacer N queries
  por request), y UI para administrarlos. El costo no tiene beneficio hoy.
- El modelo estático con matriz es el paso intermedio correcto: elimina el acoplamiento del
  `switch/case` sin pagar el costo del modelo dinámico prematuramente.

---

## Consecuencias

**Positivas:**
- La matriz completa rol → permisos es visible de un vistazo
- Agregar un rol es una línea; TypeScript garantiza exhaustividad
- Los callers no saben ni les importa si los permisos vienen de código o de DB
- El camino a RBAC dinámico es cirúrgico: solo cambia el interior de las policies

**Negativas / trade-offs:**
- Para permisos muy granulares (ej: el ORGANIZER A puede publicar pero el ORGANIZER B no),
  este modelo no alcanza — se necesita RBAC dinámico o ABAC
- Las matrices son largas si hay muchos roles × acciones; considerar dividirlas por dominio
  si superan ~6 roles o ~15 acciones

---

## Relación con otros ADRs

- [ADR-005](./ADR-005-workspace-model-b2c-b2b-refactor.md) — evolución B2C → B2B (modelo Workspace vigente); cuando llegue Fase 3, disparará la Señal 1 de este ADR
- ADR-006 — separación colaboradores / ownership; la distinción `WorkspaceMemberRole` vs
  `EventCollaboratorRole` es consecuencia directa de esa separación
