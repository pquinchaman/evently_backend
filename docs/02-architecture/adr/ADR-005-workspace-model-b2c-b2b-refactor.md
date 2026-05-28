# ADR-005: Modelo Workspace — Refactorización radical para soporte B2C y B2B

## Estado

Aprobado — Supersede a [ADR-003](./ADR-003-b2c-to-b2b-product-evolution.md)

## Fecha

2026-05-28

---

## Contexto

ADR-003 estableció una ruta de evolución B2C → B2B basada en agregar `organization_id` nullable en
`users` y `events`. Esa decisión fue correcta en el momento: el MVP no tenía casos de uso B2B
confirmados y la complejidad no se justificaba.

Sin embargo, durante el análisis del producto surgieron tres escenarios B2C reales que el modelo
actual no puede resolver:

**Escenario 1 — Delegación de gestión (boda)**
El organizador principal quiere que un familiar o wedding planner gestione los invitados. Hoy solo
el `owner_id` tiene acceso. No hay mecanismo de delegar operación sin transferir la cuenta.

**Escenario 2 — Ausencia del organizador (corporativo)**
El empleado que creó el evento en Evently entra en licencia o vacaciones. Nadie más puede operar
el evento. La empresa queda bloqueada.

**Escenario 3 — Empresa de gestión vs cliente (el más crítico)**
Una empresa de gestión de eventos crea la cuenta en Evently y crea el evento en nombre del cliente.
Si la relación comercial se rompe, el cliente real pierde acceso a su propia lista de invitados y
RSVPs. No hay mecanismo de recuperación. Evently se convierte involuntariamente en herramienta de
lock-in del proveedor sobre el cliente.

Este tercer escenario tiene una implicación de confianza: si Evently quiere ser adoptada por
empresas de gestión de eventos (un segmento B2C legítimo y de alto volumen), necesita garantizar
que el cliente final siempre puede recuperar sus datos.

### Por qué el enfoque de ADR-003 no es suficiente

El enfoque de `organization_id` nullable resuelve el caso donde una organización tiene empleados
que gestionan eventos. Pero no resuelve:

- La colaboración a nivel de evento individual (escenarios 1 y 2)
- El escenario 3, donde la "organización" es el proveedor y el evento pertenece al cliente
- La visibilidad agregada de múltiples eventos para un equipo de trabajo
- La necesidad de roles granulares por evento, independientes de los roles de la organización

---

## Decisión

Se adopta el **modelo Workspace** como unidad central de propiedad de eventos.

### El concepto central

```
Antes:  User ──owns──> Events
Después: Workspace ──contains──> Events
         User ──owns──> Personal Workspace  (auto-creado, transparente en B2C)
         User ──member──> Team Workspace    (explícito, opt-in para B2B)
```

Un Workspace tiene dos variantes:
- **Personal**: creado automáticamente al registrar un usuario. El usuario B2C nunca lo ve
  explícitamente — la experiencia es idéntica a la actual.
- **Team**: creado explícitamente cuando un usuario quiere colaborar con su equipo.
  Tiene múltiples miembros con roles. Este es el unlock B2B.

### Por qué Workspace y no Organization

`Organization` implica una estructura formal con billing, multi-tenancy pesada y jerarquías
complejas. `Workspace` es un contenedor neutro que puede ser personal o compartido. Un workspace
personal es conceptualmente idéntico a "mi cuenta" — no requiere que el usuario aprenda un nuevo
concepto. Un workspace de equipo es el paso natural hacia B2B sin cambiar la metáfora del producto.

Este es el mismo patrón usado por Figma, Linear, y Notion: misma base de código, misma UX base,
comportamiento diferente según el tipo de workspace.

### Modelo de autorización jerárquico

```
Nivel workspace (macro):
  owner    → control total del workspace y todos sus eventos
  admin    → gestiona miembros y todos los eventos del workspace
  organizer → gestiona los eventos que tiene asignados
  viewer   → solo lectura de todos los eventos del workspace
  client   → solo lectura de eventos específicos (acceso de cliente externo)

Nivel evento (micro):
  Overrides granulares por evento, independientes del rol de workspace.
  Permite dar acceso a alguien externo a un evento específico sin darle
  acceso a todo el workspace.
```

La lógica de resolución sigue esta jerarquía:
1. ¿Es owner del workspace? → puede todo
2. ¿Tiene rol en el workspace? → permisos según rol
3. ¿Tiene rol específico en el evento? → override granular
4. Ninguno → ForbiddenException

---

## Cambios al modelo de datos

### Tablas eliminadas / reemplazadas

Ninguna tabla existente se elimina. Los cambios son aditivos excepto por `events.owner_id`.

### Cambios en tabla `events`

| Campo | Cambio |
|---|---|
| `owner_id` | Eliminado — reemplazado por `workspace_id` |
| `workspace_id` | Nuevo FK → `workspaces.id` |
| `contact_email` | Nuevo campo nullable — habilita el flujo de claim |
| `created_by_id` | Sin cambio — mantiene el audit trail |
| `updated_by_id` | Sin cambio |

### Tablas nuevas

`workspaces` — la unidad de propiedad de eventos
`workspace_members` — miembros del workspace con roles e invitaciones
`event_collaborators` — acceso específico por evento (override del workspace)

Ver esquema completo en el plan de refactorización.

---

## Impacto en la capa de autorización

El cambio más importante no es de datos sino de código: toda la lógica de autorización
que hoy está esparcida en cada command handler se centraliza en dos servicios:

- `WorkspaceAccessService` — quién puede hacer qué en un workspace
- `EventAccessService` — quién puede hacer qué en un evento

Todos los handlers pasan de:
```typescript
if (existingEntity.ownerId !== payload.ownerId) throw new ForbiddenException()
```
A:
```typescript
await this.eventAccessService.assertCan(payload.actorId, payload.id, EventAction.PUBLISH)
```

Este es el cambio que elimina la deuda técnica de autorización y hace que cualquier
feature futura de colaboración o B2B se implemente en un solo lugar.

---

## Consecuencias

### Beneficios

- El modelo B2C funciona exactamente igual que hoy (workspace personal es transparente)
- Los tres escenarios problemáticos quedan resueltos en Fase 1 y Fase 2
- La arquitectura de autorización es testeable de forma aislada
- Cada nueva feature de colaboración se construye sobre `EventAccessService` sin tocar handlers
- El camino a B2B real (team workspace con billing) es una extensión directa, no una reescritura
- El escenario 3 queda resuelto via `contact_email` + flujo de claim

### Costos

- Requiere migrar las migraciones existentes (clean slate desde la Fase 0)
- Requiere un servicio de email transaccional (Fase 1) que no estaba en el stack
- El frontend necesita pantallas nuevas para los flujos de colaboración y workspace
- El `AuthenticatedUser` necesita incluir el contexto de workspace activo

### Lo que NO cambia

- La experiencia B2C base: crear evento, gestionar invitados, ver RSVPs
- El módulo de public (acceso sin auth via slug)
- La estructura CQRS de los módulos existentes
- El sistema de activity timeline
- Los tipos de evento, estados del lifecycle, y todas las reglas de negocio actuales

---

## Relación con ADR-003

ADR-003 propuso agregar `organization_id` nullable para B2B. Esa ruta sigue siendo válida como
concepto (agregar B2B sin romper B2C), pero el modelo Workspace es arquitectónicamente superior
porque:

1. Resuelve colaboración B2C (ADR-003 no la resolvía)
2. Elimina la ambigüedad de `organization_id = null` como flag de comportamiento
3. El workspace personal hace explícito que todo usuario tiene un "contenedor" para sus eventos
4. Los roles de workspace son más ricos que el simple enum `OWNER/ADMIN/MEMBER` de ADR-003
5. El modelo de autorización centralizado es más seguro y mantenible

ADR-003 queda **supersedido**. Las observaciones sobre naming genérico y separación de
`owner_id`/`created_by_id` siguen vigentes y se mantienen.

---

## Referencias

- [Plan de Refactorización Radical](../../../../REFACTORING-PLAN.md)
- [ADR-003 — supersedido](./ADR-003-b2c-to-b2b-product-evolution.md)
- [Módulo Events](../../04-modules/events-module.md)
- [Convenciones de seguridad](../security-conventions.md)
