# Invitations Module

Este documento es la fuente canónica del módulo de invitaciones.

## Propósito

El módulo `invitations` concentra los casos de uso para grupos de invitación, invitados nominales y RSVP asociado al grupo.

## Alcance actual

### Endpoints implementados

- `POST /api/events/:eventId/invitation-groups` - Crear grupo de invitación
- `GET /api/events/:eventId/invitation-groups` - Listar grupos de invitación del evento
- `PATCH /api/invitation-groups/:id` - Editar grupo de invitación
- `PATCH /api/guests/:id` - Editar invitado nominal

### Estado funcional

- Creación autenticada de invitation groups por evento
- Validación de ownership sobre el evento
- Generación de `invitationCode` único
- Creación automática del guest contacto del grupo (`isGroupContact: true`)
- Creación automática del RSVP inicial en estado `pending`
- Persistencia transaccional del agregado inicial
- Listado de grupos con relaciones cargadas (guests, rsvp)
- Edición de grupos de invitación (`invitationLabel`, `openCompanionCapacity`) con validación de invariante de capacidad vs RSVP confirmado
- Edición de invitados nominales (`fullName`, `ageGroup`, `email`, `phone`) con validación de contacto mínimo para el group contact

## Estructura del módulo

```text
src/invitations/
├── commands/
│   ├── create-invitation-group/
│   ├── update-invitation-group/
│   └── update-guest/
├── http/
│   ├── controllers/
│   ├── requests/
│   └── responses/
├── queries/
├── services/
├── invitations.module.ts
└── index.ts
```

## Flujo funcional

### Create invitation group

1. El endpoint usa `JwtAuthGuard`.
2. Se recibe `eventId` y el payload HTTP del grupo.
3. El handler valida que el evento exista.
4. El handler valida que el evento pertenezca al usuario autenticado.
5. `InvitationCodeService` genera un código de invitación único.
6. Se crea `InvitationGroup`.
7. Se crea el guest contacto del grupo (`isGroupContact: true`) con los datos de `primaryGuest` del request.
8. Se crea `Rsvp` inicial en estado `pending` y contadores en cero.
9. Todo el proceso ocurre dentro de una transacción.

### Find invitation groups

1. El endpoint usa `JwtAuthGuard`.
2. Se recibe `eventId`.
3. El handler valida que el evento exista y pertenezca al usuario autenticado.
4. Se retornan los grupos activos (`archivedAt IS NULL`) con relaciones `guests` y `rsvp` cargadas.
5. Orden: fecha de creación descendente.

## Reglas de negocio activas

1. El acceso es autenticado mediante JWT.
2. Solo el propietario del evento puede crear, listar o editar invitation groups y guests.
3. No se puede crear un invitation group para un evento inexistente.
4. El payload requiere `primaryGuest.fullName`.
5. `primaryGuest.ageGroup` es opcional y por defecto se resuelve como `adult`.
6. `openCompanionCapacity` es opcional y por defecto se resuelve como `0`.
7. Cada creación inicializa exactamente un RSVP asociado al grupo.
8. El RSVP inicial se crea con estado `pending` y contadores en cero.
9. El listado excluye grupos archivados (`archivedAt IS NOT NULL`).
10. No se puede reducir `openCompanionCapacity` por debajo de `rsvp.confirmedOpenCompanionCount` cuando el RSVP está confirmado.
11. El guest con `isGroupContact: true` debe conservar al menos un medio de contacto (`email` o `phone`) después de una edición.
12. La edición de guests verifica ownership a través de la cadena `guest → invitationGroup → event`.

## Convenciones aplicadas

- Command handler específico para caso de uso compuesto, no CRUD genérico.
- Declaración local de entidades en el módulo: `EventEntity`, `InvitationGroupEntity`, `GuestEntity`, `RsvpEntity`.
- Serialización HTTP mediante `ResourceSerializer`.
- Construcción del agregado inicial dentro de una transacción TypeORM.

## Backlog inmediato del módulo

- Baja lógica o archivado de invitation groups
- `POST /api/invitation-groups/:groupId/guests` - Alta de invitados nominales adicionales
- `GET /api/invitation-groups/:groupId/guests` - Listado de invitados del grupo
- Baja lógica de invitados
- RSVP administrativo para organizador
- Validaciones de RSVP público condicionadas por estado del evento y `rsvpEnabled`

## Referencias

- [Estado de implementación](../07-status/implementation-status.md)
- [Guest Management Domain](../03-domain/guest-management-domain.md)
- [Arquitectura de módulos](../02-architecture/module-architecture.md)
- [HTTP Response Contract](../05-api/http-response-contract.md)
