> **ARCHIVADO — Supersedido por [ADR-005](../ADR-005-workspace-model-b2c-b2b-refactor.md)**
> El enfoque de `organization_id` nullable fue reemplazado por el modelo Workspace.
> Este documento se conserva como registro histórico de la decisión original.

---

# ADR-003: Modelo de organizador — B2C como base, B2B como evolución gradual

## Estado

**Supersedido por [ADR-005](../ADR-005-workspace-model-b2c-b2b-refactor.md)**

El enfoque de `organization_id` nullable fue reemplazado por el modelo Workspace, que resuelve
además los escenarios de colaboración B2C que ADR-003 no cubría. Ver ADR-005 para el
razonamiento completo.

## Contexto

Durante el diseño del MVP se identificaron dos interpretaciones posibles del rol "organizador" en Evently:

**Modelo A — Organizador profesional (B2B/SaaS)**
Un wedding planner o empresa de eventos usa Evently para gestionar los eventos de sus clientes. Tiene múltiples eventos asociados a distintas personas o empresas contratantes.

**Modelo B — Organizador personal (B2C)**
El protagonista del evento (novio, quinceañera, anfitrión) se registra en Evently para gestionar su propio evento. Un usuario es dueño directo de su evento.

La pregunta es cuál modelo adoptar para el MVP y cómo preparar la arquitectura para no bloquear la evolución futura.

## Decisión

**El MVP de Evently adopta el Modelo B (B2C).** El organizador es la persona protagonista del evento.

La arquitectura del esquema de base de datos se diseña de forma que la evolución al Modelo A (B2B) sea una adición incremental sin breaking changes.

### Modelo de datos actual (Fase 1 — B2C)

```
users ──(owner_id)──► events ──► invitation_groups ──► guests
```

- `UserEntity`: persona física con nombre, email y contraseña. Sin roles ni organización.
- `EventEntity.owner_id`: apunta directamente al usuario que posee el evento.
- `EventEntity.created_by_id` / `updated_by_id`: campos de auditoría que ya separan "quién es dueño" de "quién actuó sobre el registro".

### Modelo de datos futuro (Fase 2 — B2B)

Cuando exista un caso de uso real de organizador profesional, se agregan dos cambios:

1. Nueva entidad `organizations` (nombre, plan de suscripción, datos de billing).
2. Campo `organization_id` nullable en `users` + campo `role` enum (`OWNER`, `ADMIN`, `MEMBER`).
3. Campo `organization_id` nullable en `events`.

```
organizations ──► users (con role) ──► events (con org_id nullable)
                                           └──► invitation_groups ──► guests
```

**Regla del puente:**
- `organization_id = null` → comportamiento B2C. El usuario es el dueño directo del evento.
- `organization_id` presente → comportamiento B2B. El evento pertenece a la organización; el usuario es un manager con rol asignado.

Los registros existentes del MVP tienen `organization_id = null` y no requieren migración de datos.

## Por qué no se implementa B2B desde el inicio

1. El MVP apunta a bodas: un evento de una sola persona o pareja, no de una empresa.
2. La complejidad B2B (multi-tenancy, roles, billing por org) triplicaría el esfuerzo de desarrollo sin validar primero el producto.
3. No hay casos de uso reales de organizador profesional en la etapa actual.

## Lo que ya facilita la evolución (código actual)

- El naming es genérico: `Event`, `owner`, `InvitationGroup` — nunca `Wedding` o `Groom`.
- `created_by_id` y `updated_by_id` en `events` ya modelan la separación entre dueño y actor, patrón necesario en B2B cuando un asistente opera en nombre del organizador.
- No hay lógica de negocio que asuma que el owner es una "persona física" — el `owner_id` es simplemente un UUID.

El salto a Fase 2 será un `ALTER TABLE` con columnas nullable, no una refactorización de arquitectura.

## Lo que NO se implementa antes de tiempo

- Entidad `Organization`.
- Campo `role` en `UserEntity`.
- Campo `organization_id` en `EventEntity` o `UserEntity`.
- Middleware de multi-tenancy.

Estos elementos se agregan únicamente cuando exista un caso de uso B2B confirmado.

## Consecuencias

### Beneficios

- MVP simple y enfocado en el caso de uso real (B2C, bodas).
- Zero deuda arquitectónica: la evolución B2B no requiere reescribir nada de lo actual.
- La separación `owner_id` / `created_by_id` / `updated_by_id` ya es el patrón correcto para ambos modelos.

### A tener en cuenta

- Cualquier feature que involucre gestión de usuarios, permisos entre usuarios o multi-tenancy debe evaluarse si corresponde a Fase 2 antes de implementarse.
- No agregar lógica que asuma que `owner_id` es siempre una "persona física" — debe tratarse como una cuenta.

## Referencias

- [ADR-005 — decisión que supersede este ADR](../ADR-005-workspace-model-b2c-b2b-refactor.md)
- [Especificación MVP](../../../01-product/mvp-spec.md)
- [Arquitectura de módulos](../../module-architecture.md)
- [Guest Management Domain](../../../03-domain/guest-management-domain.md)
