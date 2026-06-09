# Refactorización Backend — Índice

> Documentación técnica del refactor.

---

## Fases

| Fase | Documento | Estado |
|---|---|---|
| **Fase 0** | [Fundación del modelo](./fase-0-fundacion.md) | `✅ Completada` |
| **Fase 1** | [Colaboración B2C](./fase-1-colaboracion-b2c.md) | `✅ Completada (backend)` |
| **Fase 2** | [Team Workspace](./fase-2-team-workspace.md) | `🔄 Backend completo — Frontend parcial` |
| **Fase 3** | [Herramientas profesionales](./fase-3-herramientas-profesionales.md) | `📋 Pendiente` |

> Para el estado detallado de qué está implementado en cada fase ver [07-status/b2b-migration-status.md](../07-status/b2b-migration-status.md).

---

## Referencia rápida — estructura de módulos post-refactor

```
src/
├── auth/                         módulo existente — modificado en Fase 0
├── events/                       módulo existente — handlers refactorizados en Fase 0
├── workspaces/                   módulo nuevo — Fase 0 (base) + Fase 2 (team)
├── event-collaborators/          módulo nuevo — Fase 1
├── invitations/                  módulo existente — sin cambios
├── rsvp/                         módulo existente — sin cambios
├── public/                       módulo existente — extendido en Fase 2 (portal)
├── activity/                     módulo existente — nuevos tipos en Fase 1
├── dashboard/                    módulo existente — sin cambios en Fase 0
├── domain/
│   └── entities/
│       ├── workspace.entity.ts          nueva — Fase 0
│       ├── workspace-member.entity.ts   nueva — Fase 0
│       ├── event-collaborator.entity.ts nueva — Fase 0
│       ├── event.entity.ts              modificada — Fase 0
│       └── user.entity.ts               modificada — Fase 0
└── shared/
    └── security/
        └── services/
            ├── workspace-access.service.ts  nueva — Fase 0
            └── event-access.service.ts      nueva — Fase 0
```

---

## Referencia rápida — jerarquía de autorización

```
EventAccessService.assertCan(userId, eventId, action)
  │
  ├── 1. ¿Es owner del workspace del evento?    → PERMITIDO
  ├── 2. ¿Tiene rol en workspace_members?       → según rol
  │         owner     → todo
  │         admin     → todo excepto delete workspace
  │         organizer → eventos asignados
  │         viewer    → solo lectura
  ├── 3. ¿Tiene rol en event_collaborators?     → override granular
  │         co_organizer → gestión completa del evento
  │         viewer       → solo lectura
  └── 4. Ninguno                                → ForbiddenException
```

---

## Decisión arquitectónica

[ADR-005 — Modelo Workspace](../02-architecture/adr/ADR-005-workspace-model-b2c-b2b-refactor.md)
