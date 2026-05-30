# Estructura del Proyecto

Este documento describe la estructura real del backend y el rol de sus carpetas principales.

## Propósito

- Explicar cómo se organiza el código hoy.
- Diferenciar carpetas técnicas de módulos Nest.
- Servir como referencia estructural canónica durante la migración documental.

## Estructura principal

```text
evently_backend/
├── docs/                        # Documentación operativa y técnica vigente
├── src/
│   ├── auth/                    # Módulo de autenticación
│   ├── events/                  # Ciclo de vida del evento (crear, editar, publicar, etc.)
│   ├── event-collaborators/     # Colaboración en eventos (invitar, aceptar, remover)
│   ├── event-ownership/         # Propiedad del evento (transfer, claim)
│   ├── invitations/             # Invitaciones a asistentes (grupos, RSVP)
│   ├── rsvp/                    # RSVP público por código de invitación
│   ├── dashboard/               # Queries de dashboard
│   ├── public/                  # Endpoints públicos (vista pública del evento)
│   ├── activity/                # Timeline de actividad por evento
│   ├── workspaces/              # Gestión de workspaces y membresías
│   ├── notifications/           # Módulo global de notificaciones multi-canal
│   ├── domain/                  # Modelo compartido, no módulo Nest
│   ├── shared/                  # Infraestructura transversal técnica (no módulos Nest)
│   ├── database/                # Migraciones y seeders
│   ├── app.module.ts
│   └── main.ts
├── test/
├── package.json
├── typeorm.config.ts
└── README.md
```

## Carpeta por carpeta

### src/auth

Módulo funcional que concentra autenticación, login, register, refresh token y obtención del usuario actual.

### src/events

Módulo funcional para el ciclo de vida del evento: creación, actualización, publicación, cancelación y archivado.

### src/event-collaborators

Módulo funcional para gestión de **acceso compartido** al evento.
Responsabilidades: invitar colaboradores, aceptar/rechazar invitaciones, remover colaboradores, listar colaboradores.

No gestiona quién *es dueño* del evento — eso pertenece a `event-ownership`.

### src/event-ownership

Módulo funcional para gestión de la **propiedad exclusiva** del evento.
Responsabilidades: transferir ownership a otro usuario, reclamar un evento vía `contact_email` con código de verificación.

Ver ADR-006 para la justificación de la separación entre este módulo y `event-collaborators`.

### src/domain

Carpeta técnica para entidades y enums compartidos.

No es un módulo Nest y no debe usarse como exportador global de repositorios.

### src/notifications

Módulo Nest global (`@Global`) que centraliza todos los canales de notificación saliente.

Estructura interna:

```text
notifications/
├── notifications.module.ts      # Registra providers y exporta NotificationsService
├── notifications.service.ts     # Orquesta los canales disponibles
└── channels/
    ├── email/                   # Canal email vía Resend (Strategy: Resend | Mock)
    └── whatsapp/                # Canal WhatsApp vía Kapso (futuro)
```

Reglas:
- Los handlers y commands solo inyectan `NotificationsService`, nunca los servicios de canal directamente.
- Cada canal implementa su propia interfaz (`IEmailProvider`, `IWhatsAppProvider`, etc.).
- El provider activo se selecciona por `NODE_ENV`: `test` usa Mock, cualquier otro usa el provider real.

### src/shared

Carpeta técnica con building blocks transversales. **No contiene módulos Nest.**

Incluye, entre otros:

- CQRS base
- seguridad HTTP
- contrato HTTP
- paginación

### src/database

Infraestructura de persistencia para:

- migraciones
- seeders

## Reglas estructurales vigentes

1. Los módulos funcionales registran sus dependencias de persistencia de forma explícita.
2. `domain/`, `database/` y `shared/` son carpetas técnicas, **no módulos Nest**.
3. `shared/` contiene solo building blocks (decorators, interceptors, base handlers, interfaces). Si necesita ser un `@Module`, no pertenece a `shared/`.
4. Los canales de notificación (email, WhatsApp, SMS, push) se agregan bajo `notifications/channels/` y se exponen únicamente a través de `NotificationsService`.
5. La documentación operativa se centraliza en `docs/`.

## Estado de transición

Este documento es la referencia canónica de estructura del backend a partir de la migración documental.
