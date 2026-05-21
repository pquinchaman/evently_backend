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

- [Estado de implementación](./07-status/implementation-status.md)

### Arquitectura

- [ADR-001: centralización documental](./02-architecture/adr/ADR-001-documentation-centralization.md)
- [ADR-003: modelo de organizador — B2C base, evolución gradual a B2B](./02-architecture/adr/ADR-003-b2c-to-b2b-product-evolution.md)
- [Arquitectura de módulos](./02-architecture/module-architecture.md)
- [Estructura del proyecto](./02-architecture/project-structure.md)

### Dominio

- [Guest Management Domain](./03-domain/guest-management-domain.md)

### Módulos

- [Auth Module](./04-modules/auth-module.md)
- [Events Module](./04-modules/events-module.md)
- [Invitations Module](./04-modules/invitations-module.md)
- [RSVP Module](./04-modules/rsvp-module.md)

### Shared

- [CQRS Conventions](./02-architecture/cqrs-conventions.md)
- [Security Conventions](./02-architecture/security-conventions.md)

### API

- [HTTP Response Contract](./05-api/http-response-contract.md)
- [HTTP Response Examples](./05-api/http-response-examples.md)

### Operación

- [Local setup](./06-operations/local-setup.md)
- [Base de datos y seeders](./06-operations/database-and-seeders.md)

### Referencias estratégicas

- [Blueprint del proyecto](../../project-blueprint.md)
- [Especificación MVP](../../event-invitation-mvp-spec.md)

## Reglas de mantenimiento

1. Cada tema debe tener una sola fuente canónica.
2. Los índices resumen y enlazan; no duplican contenido.
3. El estado actual del sistema vive en un único documento.
4. Las decisiones técnicas transversales deben documentarse como ADR o convención arquitectónica.
