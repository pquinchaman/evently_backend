# Modelo Workspace — Flujos y conceptos

## Tabla de contenidos

1. [El concepto central](#1-el-concepto-central)
2. [Tipos de workspace](#2-tipos-de-workspace)
3. [Flujo de registro](#3-flujo-de-registro)
4. [Flujo de login y el JWT](#4-flujo-de-login-y-el-jwt)
5. [Flujo de creación de workspace de equipo](#5-flujo-de-creación-de-workspace-de-equipo)
6. [Flujo de invitación a un workspace](#6-flujo-de-invitación-a-un-workspace)
7. [Flujo de switch de workspace](#7-flujo-de-switch-de-workspace)
8. [Roles y permisos](#8-roles-y-permisos)
9. [Cómo se filtran los eventos](#9-cómo-se-filtran-los-eventos)
10. [Los tres perfiles del seeder y qué prueban](#10-los-tres-perfiles-del-seeder-y-qué-prueban)

---

## 1. El concepto central

Antes del refactor, los eventos pertenecían directamente al usuario:

```
User ──owns──> Event
```

Con el modelo Workspace, los eventos pertenecen a un workspace, y el usuario pertenece
al workspace. El usuario nunca es el dueño directo de un evento:

```
User ──owns──> Personal Workspace ──contains──> Events
User ──member─> Team Workspace    ──contains──> Events
```

Esto separa dos conceptos que antes estaban entrelazados:

- **Quién creó el evento** (`created_by_id`) → audit trail, nunca cambia
- **A quién pertenece el evento** (`workspace_id`) → propiedad, transferible entre contextos

---

## 2. Tipos de workspace

### Personal

- Se crea automáticamente al registrar un usuario.
- Nunca se muestra explícitamente en la UI B2C: el usuario siente que los eventos "son suyos".
- Siempre existe exactamente uno por usuario.
- Sirve como punto de entrada al JWT en el login.

### Team (Equipo)

- Lo crea explícitamente un usuario cuando quiere trabajar con otras personas.
- Puede tener múltiples miembros con roles distintos.
- Puede contener múltiples eventos (todos los del equipo/agencia).
- Un usuario puede pertenecer a varios workspaces de equipo a la vez.

---

## 3. Flujo de registro

Al hacer `POST /auth/register`, el sistema crea **tres registros** en una sola operación:

```
POST /auth/register
  { firstName, lastName, email, password }

1. INSERT INTO users
     → id: uuid generado
     → passwordHash: bcrypt(password)

2. INSERT INTO workspaces
     → type: PERSONAL
     → name: "Nombre Apellido"
     → slug: "nombre-apellido"
     → ownerId: users.id del paso anterior

3. INSERT INTO workspace_members
     → workspaceId: workspaces.id del paso anterior
     → userId: users.id del paso 1
     → role: OWNER
     → status: ACTIVE
```

El usuario no sabe que se creó un workspace — desde su perspectiva solo "creó una cuenta".

> **Estado actual**: implementado en `RegisterUserHandler` — crea usuario, workspace personal
> y workspace_member en una sola transacción.

---

## 4. Flujo de login y el JWT

El login no solo valida credenciales — también necesita saber a qué workspace pertenece
el JWT que va a generar. Siempre arranca desde el workspace personal:

```
POST /auth/login
  { email, password }

1. Busca el usuario por email → valida password
2. Busca el workspace PERSONAL del usuario
     → WHERE owner_id = user.id AND type = 'personal'
     → Si no existe → UnauthorizedException (no debería pasar post-registro)
3. Genera el accessToken con workspaceId incluido:
     {
       sub: user.id,
       email: user.email,
       fullName: user.fullName,
       workspaceId: workspace.id,   ← el personal
       sessionId: uuid
     }
```

El `workspaceId` en el JWT determina qué eventos ve y puede operar el usuario.
Todos los guards y handlers lo usan como contexto de autorización.

---

## 5. Flujo de creación de workspace de equipo

Un usuario autenticado puede crear un workspace de equipo en cualquier momento.
Al crearlo, se convierte automáticamente en su `OWNER`:

```
POST /workspaces
  Authorization: Bearer <token con workspaceId personal>
  { name: "Eventos Élite", slug: "eventos-elite", contactEmail: "hola@eventoselite.com" }

1. INSERT INTO workspaces
     → type: TEAM
     → ownerId: user.id (del JWT)

2. INSERT INTO workspace_members
     → workspaceId: nuevo workspace
     → userId: user.id
     → role: OWNER
     → status: ACTIVE
```

> **Estado actual**: `CreateWorkspaceCommand/Handler` implementados en `src/workspaces/`.
> El endpoint HTTP (`POST /workspaces`) está pendiente para Fase 1.

---

## 6. Flujo de invitación a un workspace

El owner o admin de un workspace puede invitar a nuevas personas por email.

### Paso 1 — El dueño envía la invitación

```
POST /workspaces/:workspaceId/members/invite
  { email: "diego@gmail.com", role: "organizer" }

1. INSERT INTO workspace_members
     → workspaceId: del path param
     → userId: null (aún no sabemos si tiene cuenta)
     → invitedEmail: "diego@gmail.com"
     → invitedById: user.id del JWT
     → invitationToken: uuid seguro
     → tokenExpiresAt: ahora + 7 días
     → status: PENDING

2. Envía email con link:
     https://evently.app/invitations/accept?token=<invitationToken>
```

### Paso 2A — El invitado ya tiene cuenta

```
POST /invitations/accept
  { token: "<invitationToken>" }

1. Valida token: existe, no expirado, status PENDING
2. Busca usuario por workspace_members.invitedEmail
3. Actualiza workspace_members
     → userId: user.id encontrado
     → status: ACTIVE
     → invitationToken: null
     → tokenExpiresAt: null
```

### Paso 2B — El invitado no tiene cuenta

```
El link lo lleva al registro con el token pre-cargado.

POST /auth/register
  { firstName, lastName, email, password, invitationToken }

1. INSERT INTO users
2. INSERT INTO workspaces (personal, automático)
3. INSERT INTO workspace_members (owner de su personal, automático)
4. Resuelve la invitación pendiente:
     UPDATE workspace_members
       SET userId = nuevo user.id, status = ACTIVE
       WHERE invitationToken = token
```

**Resultado en ambos casos**: el invitado tiene workspace personal propio + membresía activa
en el workspace de equipo. Son completamente independientes.

---

## 7. Flujo de switch de workspace

El JWT inicial siempre apunta al workspace personal. Para operar en un workspace de
equipo, el usuario necesita "cambiar de contexto":

```
POST /workspaces/switch
  Authorization: Bearer <token con workspace personal>
  { workspaceId: "aa0e8400-...440003" }  ← ID de "Eventos Élite"

1. Verifica que el usuario es miembro activo del workspace solicitado
     → SELECT FROM workspace_members
         WHERE workspace_id = :id AND user_id = :userId AND status = 'active'
     → Si no existe → ForbiddenException

2. Genera nuevo accessToken con el workspace de equipo:
     { sub, email, fullName, workspaceId: "Eventos Élite", sessionId }

3. El cliente guarda el nuevo token y lo usa en requests futuros
```

A partir de ese momento, `GET /events` devuelve los eventos del equipo, y crear un
evento nuevo lo asigna automáticamente a ese workspace.

> **Estado actual**: pendiente de implementar.

---

## 8. Roles y permisos

### Roles de workspace

Definen qué puede hacer un miembro dentro de todo el workspace:

| Rol | Descripción |
|---|---|
| `OWNER` | Control total: gestiona miembros, todos los eventos, puede eliminar el workspace |
| `ORGANIZER` | Gestiona eventos asignados, puede crear eventos en el workspace |
| `VIEWER` | Solo lectura de todos los eventos del workspace |
| `CLIENT` | Solo lectura de eventos específicos (cliente externo con acceso limitado) |

### Roles de colaborador de evento

Permiten dar acceso a un evento específico sin dar acceso a todo el workspace. Un usuario
externo puede tener rol en un evento aunque no sea miembro del workspace:

| Rol | Descripción |
|---|---|
| `CO_ORGANIZER` | Gestión completa del evento individual |
| `VIEWER` | Solo lectura del evento |
| `CLIENT` | Acceso del cliente final al evento (ve invitados y RSVPs) |

### Lógica de resolución de permisos

Para cualquier acción sobre un evento, el sistema evalúa en orden:

```
1. ¿Es owner del workspace?              → puede todo
2. ¿Tiene rol en el workspace?           → permisos según WorkspaceMemberRole
3. ¿Tiene rol en el evento específico?   → override granular (EventCollaboratorRole)
4. Ninguno                               → ForbiddenException
```

> **Estado actual**: `WorkspaceAccessService` y `EventAccessService` implementados en
> `src/shared/security/` con `assertOwnership()` (lógica 1: comparación directa de
> workspace IDs). Los niveles 2 y 3 (jerarquía de roles vía `workspace_members` y
> `event_collaborators`) quedan para Fase 1.

---

## 9. Cómo se filtran los eventos

El `workspaceId` del JWT es el único filtro que aplica en todas las consultas:

```typescript
// Cualquier query de eventos
WHERE workspace_id = :workspaceId  // del JWT del usuario autenticado
```

Esto garantiza aislamiento completo: un usuario nunca puede ver eventos de un workspace
al que no pertenece, sin importar cómo construya el request.

Para las operaciones de escritura (crear, editar, archivar), se verifica que el evento
pertenezca al workspace del JWT antes de ejecutar la operación:

```typescript
if (event.workspaceId !== payload.workspaceId) {
    throw new ForbiddenException();
}
```

---

## 10. Los tres perfiles del seeder y qué prueban

Los seeders del entorno local/development crean tres usuarios con escenarios distintos:

### Ana Torres — B2B Owner

| Campo | Valor |
|---|---|
| Email | `ana.torres@eventoselite.com` |
| Password | `AnaElite2027` |
| Workspace personal | `WS_ANA_PERSONAL` |
| Workspace de equipo | `WS_EVENTOS_ELITE` (rol OWNER) |

**Qué prueba**: el flujo de switch a workspace de equipo, creación y gestión de eventos
corporativos, control total como owner.

### Carlos Mendoza — B2B Organizer

| Campo | Valor |
|---|---|
| Email | `carlos.mendoza@eventoselite.com` |
| Password | `CarlosElite2027` |
| Workspace personal | `WS_CARLOS_PERSONAL` |
| Workspace de equipo | `WS_EVENTOS_ELITE` (rol ORGANIZER) |

**Qué prueba**: el mismo workspace que Ana, pero con rol reducido. Permite verificar
que las restricciones de rol funcionan correctamente (e.g., un organizer no puede
eliminar el workspace).

### José García — B2C

| Campo | Valor |
|---|---|
| Email | `jose.garcia@gmail.com` |
| Password | `JoseGarcia2027` |
| Workspace personal | `WS_JOSE_PERSONAL` |
| Workspace de equipo | ninguno |

**Qué prueba**: el flujo B2C puro. José solo ve su boda. No puede ver los eventos de
Eventos Élite. Representa al usuario individual que nunca sabe que existe un "workspace".

### Eventos sembrados

| Evento | Workspace | Tipo | Estado | Creador |
|---|---|---|---|---|
| Gala Corporativa Banco Andino 2027 | Eventos Élite | CORPORATE | PUBLISHED | Ana |
| Conferencia de Innovación y Liderazgo 2027 | Eventos Élite | CONFERENCE | DRAFT | Carlos |
| Boda de José y María 2027 | José personal | WEDDING | PUBLISHED | José |

---

## Referencias

- [ADR-005 — Decisión arquitectónica del modelo Workspace](../02-architecture/adr/ADR-005-workspace-model-b2c-b2b-refactor.md)
- [Plan de Refactorización — Fase 0](../08-refactoring/fase-0-fundacion.md)
- [Convenciones de seguridad](../02-architecture/security-conventions.md)
