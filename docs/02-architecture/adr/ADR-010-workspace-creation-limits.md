# ADR-010 — Límites de creación de workspaces de equipo

**Estado:** Diferido — implementar cuando se introduzcan planes de billing  
**Fecha:** 2026-06-01  
**Autores:** Equipo Evently

---

## Contexto

Cualquier usuario autenticado puede crear N workspaces de equipo sin restricción. Esto es
correcto hoy: no hay planes, no hay billing, y no hay usuarios B2B reales que presionen el
límite. Un organizador profesional puede gestionar múltiples agencias o clientes con workspaces
separados — ese es un caso de uso válido y esperado (ver ADR-005).

La pregunta es cuándo y cómo introducir un límite si el producto evoluciona hacia un modelo
freemium o de planes.

---

## Decisión

**No implementar ningún límite hasta que exista una estructura de planes de billing.**

Un límite sin planes no tiene semántica — no hay nada que vender ni razón para que el usuario
entienda por qué está restringido. Agregar la restricción antes del billing agrega complejidad
sin valor.

---

## Trigger para implementar

El límite se implementa cuando se cumplan **ambas** condiciones:

1. Existe una tabla `plans` o `subscriptions` que diferencia qué puede hacer cada usuario
2. Hay al menos un tier de plan que justifique la restricción (ej: Free vs Pro)

El esquema esperado al llegar ese momento:

| Plan | Team workspaces |
|---|---|
| Free | 1 |
| Pro | ilimitados |
| Enterprise | ilimitados + features adicionales |

---

## Cómo implementarlo cuando llegue

### Backend — única fuente de verdad

El control vive exclusivamente en `CreateWorkspaceHandler`, no en el frontend.
El frontend recibe un error y lo convierte en CTA de upgrade.

```typescript
// create-workspace.handler.ts
const teamCount = await em.count(WorkspaceEntity, {
  where: { ownerId, type: WorkspaceType.TEAM },
})

const limit = await this.planService.getTeamWorkspaceLimit(ownerId)
// limit: number | null   (null = ilimitado)

if (limit !== null && teamCount >= limit) {
  throw new ForbiddenException('TEAM_WORKSPACE_LIMIT_REACHED')
}
```

Usar un código de error semántico (`TEAM_WORKSPACE_LIMIT_REACHED`) en lugar de un mensaje
de texto permite que el frontend muestre el CTA de upgrade sin parsear strings.

### Modelo de datos — preparar ya el campo

Cuando se diseñe la tabla de planes, incluir el campo desde el inicio:

```sql
-- plans / subscription_tiers
team_workspace_limit  INT NULL   -- NULL = ilimitado
```

`NULL` como valor explícito de "ilimitado" evita hardcodear el número en el código y
permite cambiar los límites por plan sin deploy.

### Frontend — anticipar el estado (opcional)

Si el usuario está en plan Free y ya tiene 1 team workspace, el CTA "Crear equipo" puede
aparecer deshabilitado con tooltip "Actualizá tu plan para crear más equipos". Esto requiere
que el endpoint `GET /workspaces/mine` o `GET /auth/me` devuelva el límite del plan activo.

---

## Lo que NO hacer

- **No limitar en el frontend solamente.** El backend debe ser la fuente de verdad — el
  frontend puede ser bypasseado.
- **No hardcodear el número** (`if (count >= 1)`) en el handler. El límite debe venir del
  plan del usuario para poder cambiarlo por configuración.
- **No implementar antes del billing.** Sin planes, el usuario no tiene forma de desbloquear
  el límite y la restricción es solo fricción sin valor.

---

## Registro de tipo de cuenta en el registro

Preguntarle al usuario en el momento del registro si quiere una cuenta "personal" o "de equipo"
**no es la práctica recomendada** para productos SaaS. Los productos maduros (Notion, Figma,
Linear, Slack) crean un workspace personal por defecto y dejan que el usuario lo expanda cuando
lo necesita.

El intent B2B se captura mejor con:
- Una pregunta de onboarding post-registro ("¿Cómo vas a usar Evently?")
- Detección heurística del dominio de email (corporativo vs personal)
- El propio comportamiento del usuario (crea un team workspace → candidato B2B)

El billing se introduce en el momento en que el usuario intenta crear un team workspace o supera
un límite de feature — no antes.

---

## Relación con otros ADRs

- ADR-005 — modelo Workspace; establece que múltiples team workspaces por usuario son un caso
  de uso válido (agencias, clientes)
- ADR-009 — modelo RBAC; cuando lleguen los planes, los permisos pueden variar por plan además
  de por rol
