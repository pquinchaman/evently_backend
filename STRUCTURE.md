# Estructura del Proyecto Evently Backend

## Estado Actual

El backend ya tiene una base funcional y una implementacion parcial de modulos:

- Auth: implementado
- Events: implementado parcialmente
- Guests: pendiente
- Rsvps: pendiente
- Public: pendiente

El modelo de dominio vigente para invitados y confirmaciones es:

Event -> InvitationGroup -> Guest
Event -> InvitationGroup -> Rsvp

Este documento describe la estructura real del proyecto hoy y el modelo de dominio actual.

## Estructura de Directorios

```text
evently_backend/
├── src/
│   ├── auth/                          # Modulo de autenticacion
│   │   ├── commands/
│   │   ├── enums/
│   │   ├── http/
│   │   │   ├── controllers/
│   │   │   ├── requests/
│   │   │   └── responses/
│   │   ├── queries/
│   │   ├── services/
│   │   ├── strategies/
│   │   ├── auth.module.ts
│   │   ├── index.ts
│   │   ├── README.md
│   │   └── REFRESH_TOKENS.md
│   │
│   ├── events/                        # Modulo de eventos
│   │   ├── commands/
│   │   ├── http/
│   │   │   ├── controllers/
│   │   │   ├── requests/
│   │   │   └── responses/
│   │   ├── queries/
│   │   ├── services/
│   │   ├── events.module.ts
│   │   ├── index.ts
│   │   └── README.md
│   │
│   ├── domain/                        # Modelo de dominio compartido
│   │   ├── entities/
│   │   │   ├── auth-session.entity.ts
│   │   │   ├── event.entity.ts
│   │   │   ├── guest.entity.ts
│   │   │   ├── invitation-group.entity.ts
│   │   │   ├── rsvp.entity.ts
│   │   │   └── user.entity.ts
│   │   └── enums/
│   │       ├── event-type.enum.ts
│   │       ├── guest-age-group.enum.ts
│   │       └── rsvp-status.enum.ts
│   │
│   ├── shared/                        # Infraestructura y utilidades compartidas
│   │   ├── cqrs/
│   │   ├── http/
│   │   ├── pagination/
│   │   └── security/
│   │
│   ├── database/                      # Persistencia
│   │   ├── migrations/
│   │   └── seeders/
│   │
│   ├── app.module.ts
│   └── main.ts
│
├── test/
├── package.json
├── tsconfig.json
├── nest-cli.json
├── typeorm.config.ts
├── setup.sh
└── README.md
```

## Modelo de Dominio

### UserEntity

- id
- firstName
- lastName
- fullName
- email
- passwordHash
- createdAt
- updatedAt
- deletedAt

### AuthSessionEntity

- id
- userId
- refreshTokenHash
- expiresAt
- revokedAt
- createdAt
- updatedAt

### EventEntity

- id
- title
- slug
- eventType
- eventDate
- locationName
- locationAddress
- description
- rsvpEnabled
- ownerId
- createdById
- updatedById
- createdAt
- updatedAt
- invitationGroups

### InvitationGroupEntity

- id
- eventId
- invitationCode
- invitationLabel
- contactEmail
- contactPhone
- openCompanionCapacity
- createdAt
- updatedAt
- archivedAt
- guests
- rsvp

### GuestEntity

- id
- groupId
- fullName
- ageGroup
- isGroupContact
- email
- phone
- createdAt
- updatedAt
- removedAt

### RsvpEntity

- id
- groupId
- status
- confirmedGuestCount
- confirmedOpenCompanionCount
- confirmedAt
- createdAt
- updatedAt

## Relaciones Principales

- User 1:N Event
- User 1:N AuthSession
- Event 1:N InvitationGroup
- InvitationGroup 1:N Guest
- InvitationGroup 1:1 Rsvp

## Auditoria del Modelo

Patrones vigentes:

- Auditoria temporal: createdAt, updatedAt
- Soft delete semantico: archivedAt en InvitationGroup, removedAt en Guest
- Marca de negocio: confirmedAt en Rsvp

Patron ya implementado en eventos:

- createdById
- updatedById

Patron documentado como futura implementacion para invitados y RSVP:

- InvitationGroup: createdById, updatedById
- Guest: createdById, updatedById
- Rsvp: createdById y updatedById solo si el caso de uso es administrativo o si se define un audit log separado para el flujo publico

## Endpoints Implementados

### Auth

- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/refresh
- GET /api/auth/me

### Events

- POST /api/events
- GET /api/events
- PATCH /api/events/:id

## Endpoints Planeados

### Events

- GET /api/events/:id
- DELETE /api/events/:id
- GET /api/events/:id/dashboard

### Guest Groups

- POST /api/events/:eventId/guest-groups
- GET /api/events/:eventId/guest-groups
- PATCH /api/guest-groups/:id
- DELETE /api/guest-groups/:id

### Guests

- POST /api/guest-groups/:groupId/guests
- GET /api/guest-groups/:groupId/guests
- PATCH /api/guests/:id
- DELETE /api/guests/:id

### Public

- GET /api/public/events/:slug
- POST /api/public/rsvp

## Convenciones de Arquitectura

- Cada modulo funcional separa http, commands, queries y services
- La capa http expone controllers y DTOs de request/response
- Los casos de uso siguen CQRS con handlers concretos por feature
- El dominio compartido vive en src/domain y no en modulos Nest globales
- shared/cqrs contiene handlers base reutilizables, no handlers finales registrables

## Sistema de Seeders

El sistema de seeders vive en src/database/seeders y hoy cubre datos iniciales de User y Event.

Comandos principales:

- npm run seed:run
- npm run seed:run:dev

## Referencias

- [README.md](./README.md)
- [src/auth/README.md](./src/auth/README.md)
- [src/events/README.md](./src/events/README.md)
- [../GUEST_DOMAIN_MODEL.md](../GUEST_DOMAIN_MODEL.md)
- [../event-invitation-mvp-spec.md](../event-invitation-mvp-spec.md)