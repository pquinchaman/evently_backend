# Especificación MVP — Evently Backend

## Visión del Producto

Evently es una plataforma de invitaciones digitales e interactivas. Su punto de partida son las **bodas**, con arquitectura diseñada para expandirse a cualquier tipo de evento sin romper contratos existentes.

Evolución prevista:

    Invitaciones de Boda → Plataforma de Gestión de Eventos

Tipos de evento soportados (catálogo):

| Valor | Descripción |
|---|---|
| `wedding` | Boda |
| `birthday` | Cumpleaños |
| `corporate` | Evento corporativo |
| `graduation` | Graduación |

## Dominios del MVP

| Dominio | Descripción |
|---|---|
| Auth | Registro, login y acceso autenticado |
| Workspaces | Organización de equipos y ownership de eventos |
| Events | Creación y ciclo de vida del evento |
| Invitations | Gestión de grupos de invitación y guests nominales |
| RSVP | Confirmación de asistencia |
| Public | Acceso sin autenticación para invitados |
| Activity Timeline | Bitácora cronológica de actividad del evento |

## Stack Tecnológico

- **Runtime:** Node.js
- **Framework:** NestJS + TypeScript
- **Base de datos:** MySQL
- **ORM:** TypeORM
- **Patrón:** CQRS (commands y queries separados por módulo)

## Modelo de Dominio — Estructura Relacional

```text
User
 └── Workspace (1:N)
      └── Event (1:N)
           └── InvitationGroup (1:N)
                    ├── Guest (1:N)
                    └── Rsvp (1:1)
```

Ver documentación detallada: [Guest Management Domain](../03-domain/guest-management-domain.md)

## Principios de Escalabilidad

1. **Nomenclatura genérica**: usar `Event`, nunca `Wedding`.
2. **`event_type` como atributo**: la lógica de negocio no se bifurca por tipo; el tipo es descriptivo.
3. **Sin hardcoding de bodas**: todos los módulos son agnósticos al tipo de evento.
4. **Módulos independientes**: cada módulo puede evolucionar sin romper los demás.

## Alcance del MVP

### Funcionalidades incluidas

1. Registro e inicio de sesión de usuarios
2. Creación y gestión de eventos (con estados y scheduling)
3. Gestión de lista de invitados (grupos de invitación + guests nominales)
4. Página de invitación pública (acceso por código único)
5. Confirmación RSVP pública (confirm / decline)
6. Dashboard de estadísticas de asistencia por evento

### Funcionalidades excluidas (versiones futuras)

**Contenido y experiencia**
- Galería de fotos
- Línea de tiempo del evento
- Lista de reproducción de música
- Registro de regalos
- Plantillas multi-evento

**Comunicación y notificaciones**
- Notificaciones por email
- Invitaciones por WhatsApp
- Recordatorios automáticos

**Logística del evento**
- Gestión de asientos y organización de mesas
- Menú y restricciones dietéticas

**Administración avanzada**
- Transferencia de ownership de eventos entre usuarios
- Co-organizadores con permisos granulares
- Historial de auditoría de creación/modificación (createdBy/updatedBy)
- Creación de eventos en nombre de otro usuario

## Referencias

- [Estado de implementación](../07-status/implementation-status.md)
- [Guest Management Domain](../03-domain/guest-management-domain.md)
- [Arquitectura de módulos](../02-architecture/module-architecture.md)
- [CQRS Conventions](../02-architecture/cqrs-conventions.md)
- [Módulos del backend](../04-modules/)
