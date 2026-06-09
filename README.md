# Evently Backend

Backend de Evently construido con NestJS, TypeScript, TypeORM y MySQL.

Este README ahora funciona como punto de entrada breve. La documentación operativa y técnica se está centralizando en `docs/`.

Versión actual del backend: `7.1.1`.

## Inicio rápido

```bash
./setup.sh
```

O manualmente:

```bash
npm install
npm run migration:run
npm run seed:run
npm run start:dev
```

Base URL local:

- `http://localhost:3000/api`

## Estado actual

- Auth: implementado (registro, login, refresh, cambio de contraseña, perfil)
- Workspaces: implementado (workspace personal + equipo, miembros, invitaciones, switch, dashboard, capabilities)
- Events: implementado (CRUD + estados + scheduling + share links + filtros)
- Invitations: implementado (grupos de invitación, guests nominales, colaboradores de evento)
- RSVP: implementado (overview cross-event, detalle por evento, registro de asistencia)
- Public: implementado (invitación pública por código, RSVP público, portal por share token)
- Activity Timeline: implementado (bitácora por evento, cursor-based, 12 tipos de acción)

Para el estado técnico detallado ver [docs/07-status/implementation-status.md](./docs/07-status/implementation-status.md).
Para el estado de la migración B2B ver [docs/07-status/b2b-migration-status.md](./docs/07-status/b2b-migration-status.md).

Los seeders locales crean un usuario administrador y un usuario organizador de desarrollo. Ver [docs/06-operations/database-and-seeders.md](./docs/06-operations/database-and-seeders.md).

## Documentación

- [Índice de documentación](./docs/README.md)
- [Estado de implementación](./docs/07-status/implementation-status.md)
- [Arquitectura de módulos](./docs/02-architecture/module-architecture.md)
- [Estructura del proyecto](./docs/02-architecture/project-structure.md)
- [Guest Management Domain](./docs/03-domain/guest-management-domain.md)
- [Guests Module](./docs/04-modules/guests-module.md)
- [HTTP Response Contract](./docs/05-api/http-response-contract.md)
- [Especificación MVP](./docs/01-product/mvp-spec.md)
- [**Guía de Versionado**](../VERSIONING-GUIDE.md) - Cuándo aumentar versión del package.json

## Alcance de este archivo

Este archivo no debe volver a mezclar:

1. Estado actual del sistema.
2. Roadmap extenso.
3. Reglas de arquitectura detalladas.
4. Documentación de módulos o de dominio.

Ese contenido debe vivir en su documento canónico dentro de `docs/` o en los documentos estratégicos de la raíz del workspace.

## Licencia

UNLICENSED - Proyecto privado
