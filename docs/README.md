# Documentación Operativa de Evently Backend

Esta carpeta centraliza la documentación operativa y técnica vigente del backend.

## Propósito

- Reducir duplicación entre archivos Markdown.
- Mejorar la trazabilidad de cambios en Git.
- Definir una fuente canónica por tema.

## Alcance

Aquí vive la documentación activa del backend y sus convenciones.

Los documentos estratégicos o de planeación se mantienen fuera de esta carpeta.

## Estado de la migración

La migración documental principal del backend quedó consolidada en `docs/`.

## Índice

### Estado

- [Estado de implementación técnica](./07-status/implementation-status.md)
- [Estado de migración B2B](./07-status/b2b-migration-status.md)
- [Plan de implementación — Activity Timeline](./07-status/activity-timeline-implementation-plan.md)

### Arquitectura

- [ADR-001: centralización documental](./02-architecture/adr/ADR-001-documentation-centralization.md)
- [ADR-003: modelo de organizador — B2C base (archivado)](./02-architecture/adr/archived/ADR-003-b2c-to-b2b-product-evolution.md)
- [ADR-004: Timeline de actividad de evento — arquitectura asincrónica con EventBus](./02-architecture/adr/ADR-004-activity-timeline.md)
- [ADR-005: Modelo Workspace — refactorización radical B2C/B2B](./02-architecture/adr/ADR-005-workspace-model-b2c-b2b-refactor.md)
- [Arquitectura de módulos](./02-architecture/module-architecture.md)
- [Estructura del proyecto](./02-architecture/project-structure.md)

### Dominio

- [Workspace Model — flujos y conceptos](./03-domain/workspace-model.md)
- [Event Lifecycle States](./03-domain/event-lifecycle-states.md)
- [Guest Management Domain](./03-domain/guest-management-domain.md)
- [Activity Timeline Domain](./03-domain/activity-timeline-domain.md)

### Módulos

- [Auth Module](./04-modules/auth-module.md)
- [Events Module](./04-modules/events-module.md)
- [Workspace Module](./04-modules/workspace-module.md)
- [Invitations Module](./04-modules/invitations-module.md)
- [RSVP Module](./04-modules/rsvp-module.md)
- [Public Module](./04-modules/public-module.md)
- [Dashboard Module](./04-modules/dashboard-module.md)
- [Activity Timeline Module](./04-modules/activity-timeline-module.md)

### Shared

- [CQRS Conventions](./02-architecture/cqrs-conventions.md)
- [Security Conventions](./02-architecture/security-conventions.md)

### API

- [HTTP Response Contract](./05-api/http-response-contract.md)
- [HTTP Response Examples](./05-api/http-response-examples.md)

### Operación

- [Local setup](./06-operations/local-setup.md)
- [Base de datos y seeders](./06-operations/database-and-seeders.md)

### Producto

- [Especificación MVP](./01-product/mvp-spec.md)

## Reglas de mantenimiento

1. Cada tema debe tener una sola fuente canónica.
2. Los índices resumen y enlazan; no duplican contenido.
3. El estado actual del sistema vive en un único documento.
4. Las decisiones técnicas transversales deben documentarse como ADR o convención arquitectónica.
