# Invitations Module

Este documento es la fuente canónica del módulo de invitaciones.

## Propósito

El módulo `invitations` concentra los casos de uso para grupos de invitación, invitados nominales y RSVP asociado al grupo.

## Alcance actual

### Endpoints implementados

- `POST /api/events/:eventId/invitation-groups` - Crear grupo de invitación
- `GET /api/events/:eventId/invitation-groups` - Listar grupos de invitación del evento
- `PATCH /api/invitation-groups/:id` - Editar grupo de invitación
- `POST /api/invitation-groups/:groupId/guests` - Agregar invitado nominal al grupo
- `GET /api/invitation-groups/:groupId/guests` - Listar invitados del grupo
- `PATCH /api/guests/:id` - Editar invitado nominal
- `PATCH /api/guests/:id/promote` - Promover invitado a contacto principal del grupo
- `PATCH /api/guests/:id/attendance` - Registrar asistencia del invitado (`isAttending: boolean | null`)

### Estado funcional

- Creación autenticada de invitation groups por evento
- Validación de ownership sobre el evento
- Generación de `code` único
- Creación automática del guest contacto del grupo (`isGroupContact: true`)
- Creación automática del RSVP inicial en estado `pending`
- Persistencia transaccional del agregado inicial
- Listado de grupos con relaciones cargadas (guests, rsvp)
- Alta de invitados nominales adicionales al grupo (`isGroupContact: false`)
- Listado de guests del grupo (activos, ordenados por `isGroupContact DESC, createdAt ASC`)
- Edición de invitados nominales (`fullName`, `ageGroup`, `email`, `phone`) con validación de contacto mínimo para el group contact
- Edición de grupos de invitación (`label`, `companionLimit`) con validación de invariante de capacidad vs RSVP confirmado
- Promoción atómica de contacto principal del grupo con swap transaccional
- Registro de asistencia del invitado (`isAttending`) con validación de ownership

## Estructura del módulo

```text
src/invitations/
├── commands/
│   ├── create-invitation-group/
│   ├── update-invitation-group/
│   ├── add-guest/
│   ├── update-guest/
│   ├── promote-guest-to-contact/
│   └── confirm-guest-attendance/
├── http/
│   ├── controllers/
│   ├── requests/
│   └── responses/
├── queries/
│   ├── find-invitation-groups/
│   └── find-group-guests/
├── services/
├── invitations.module.ts
└── index.ts
```

## Flujo funcional

### Create invitation group

1. El endpoint usa `JwtAuthGuard`.
2. Se recibe `eventId` y el payload HTTP del grupo.
3. El handler valida que el evento exista.
4. El handler valida que el usuario tiene acceso: primero comprueba `event.workspaceId === user.workspaceId`; si no coincide, verifica que exista un registro activo en `event_collaborators` para ese usuario y evento (`deletedAt IS NULL`). Si ninguna condición se cumple, lanza `ForbiddenException`.
5. `InvitationCodeService` genera un código de invitación único.
6. Se crea `InvitationGroup`.
7. Se crea el guest contacto del grupo (`isGroupContact: true`) con los datos de `primaryGuest` del request.
8. Se crea `Rsvp` inicial en estado `pending` y contadores en cero.
9. Todo el proceso ocurre dentro de una transacción.

### Find invitation groups

1. El endpoint usa `JwtAuthGuard`.
2. Se recibe `eventId` y `userId` del usuario autenticado.
3. El handler valida que el evento exista.
4. El handler valida que el usuario tiene acceso: primero comprueba `event.workspaceId === user.workspaceId`; si no coincide, verifica membresía activa en `event_collaborators`. Si ninguna condición se cumple, lanza `ForbiddenException`.
5. Se retornan los grupos activos (`archivedAt IS NULL`) con relaciones `guests` y `rsvp` cargadas.
6. Orden: fecha de creación descendente.

### Add guest to group

1. El endpoint usa `JwtAuthGuard`.
2. Se recibe `groupId` y el payload del nuevo guest.
3. El handler valida que el grupo exista y no esté archivado (`archivedAt IS NULL`).
4. El handler verifica ownership a través de `invitationGroup → event → ownerId`.
5. Se crea el `GuestEntity` con `isGroupContact: false`.
6. Se retorna el guest creado serializado con `GuestResponseDto`.

### Find guests of group

1. El endpoint usa `JwtAuthGuard`.
2. Se recibe `groupId`.
3. El handler verifica ownership a través de `invitationGroup → event → ownerId`.
4. Se retornan solo los guests activos del grupo (`removedAt IS NULL`).
5. Orden: `isGroupContact DESC, createdAt ASC` — el contacto principal aparece primero.

## Reglas de negocio activas

1. El acceso es autenticado mediante JWT.
2. Pueden crear y listar invitation groups: el propietario del workspace del evento **o** cualquier colaborador activo del evento (`event_collaborators.deleted_at IS NULL`). La edición de grupos y guests sigue validando ownership a través de la cadena de entidades.
3. No se puede crear un invitation group para un evento inexistente.
4. El payload requiere `primaryGuest.fullName`.
5. `primaryGuest.ageGroup` es opcional y por defecto se resuelve como `adult`.
6. `companionLimit` es opcional y por defecto se resuelve como `0`.
7. Cada creación inicializa exactamente un RSVP asociado al grupo.
8. El RSVP inicial se crea con estado `pending` y contadores en cero.
9. El listado excluye grupos archivados (`archivedAt IS NOT NULL`).
10. No se puede reducir `companionLimit` por debajo de `rsvp.confirmedCompanions` cuando el RSVP está confirmado.
11. El guest con `isGroupContact: true` debe conservar al menos un medio de contacto (`email` o `phone`) después de una edición.
12. La edición de guests verifica ownership a través de la cadena `guest → invitationGroup → event`.
13. Los guests adicionales (`isGroupContact: false`) solo requieren `fullName`; `email` y `phone` son completamente opcionales sin validación cruzada.
14. No existe límite de guests nominales por grupo.
15. Se pueden agregar guests a un grupo cuyo RSVP ya está en estado `confirmed` — no viola invariantes; solo amplía el techo nominal para una futura actualización del RSVP.
16. El alta de guests solo es posible en grupos no archivados (`archivedAt IS NULL`).
17. El listado de guests de un grupo retorna solo guests activos (`removedAt IS NULL`), ordenados por `isGroupContact DESC, createdAt ASC`.
18. Para promover un guest a contacto principal: el guest debe tener al menos un medio de contacto (`email` o `phone`).
19. La promoción es atómica: el contacto anterior pierde `isGroupContact` y el nuevo lo adquiere en la misma transacción.
20. La promoción es idempotente: si el guest ya es el contacto principal, retorna sin error ni efecto secundario.
21. Solo existe un guest con `isGroupContact: true` por grupo en todo momento.
22. `isAttending` es independiente del `rsvp.status` del grupo: un grupo con `status = confirmed` puede tener guests con `isAttending: false` o `null` porque son planos de información distintos.
23. `isAttending: null` significa que el organizador aún no ha registrado la asistencia individual del invitado — no equivale a ausencia.

### Promote guest to group contact

1. El endpoint usa `JwtAuthGuard`.
2. Se recibe `guestId` vía path param.
3. El handler busca el guest con relaciones `invitationGroup → event`.
4. Valida ownership a través de `event.ownerId`.
5. Si el guest ya es `isGroupContact: true`, retorna el guest sin efecto (idempotente).
6. Valida que el guest candidato tenga al menos `email` o `phone`.
7. Dentro de una transacción:
   - Demota al contacto actual del grupo (`isGroupContact → false`).
   - Promueve al guest indicado (`isGroupContact → true`).
8. Retorna el guest actualizado serializado con `GuestResponseDto`.

### Confirm guest attendance

1. El endpoint usa `JwtAuthGuard`.
2. Se recibe `guestId` vía path param e `isAttending: boolean | null` en el body.
3. El handler carga el guest con relaciones `invitationGroup → event`.
4. Valida ownership a través de la cadena `guest → invitationGroup → event`.
5. Actualiza únicamente el campo `isAttending` del guest.
6. Publica `EventActivityUpdatedEvent` con acción `GUEST_ATTENDANCE_CONFIRMED`.
7. Retorna el guest actualizado serializado con `GuestResponseDto`.

> `isAttending` es independiente del `Rsvp.status` del grupo. Ver [Guest Management Domain](../03-domain/guest-management-domain.md#distinción-entre-rsvp-del-grupo-e-isattending-del-invitado).

## Convenciones aplicadas

- Command handler específico para caso de uso compuesto, no CRUD genérico.
- Declaración local de entidades en el módulo: `EventCollaboratorEntity`, `EventEntity`, `InvitationGroupEntity`, `GuestEntity`, `RsvpEntity`.
- Serialización HTTP mediante `ResourceSerializer`.
- Construcción del agregado inicial dentro de una transacción TypeORM.
- Operaciones que afectan múltiples entidades de forma atómica (promote, create group) usan `DataSource.transaction()` directamente y no extienden los handlers base abstractos.

## Backlog inmediato del módulo

- Baja lógica de invitados nominales (`removedAt`)
- RSVP administrativo para organizador
- Validaciones de RSVP público condicionadas por estado del evento y `canRsvp`

## Backlog diferido

- Baja lógica o archivado de invitation groups (`archivedAt`) — diferido, no bloquea ningún flujo activo

## Referencias

- [Estado de implementación](../07-status/implementation-status.md)
- [Guest Management Domain](../03-domain/guest-management-domain.md)
- [Arquitectura de módulos](../02-architecture/module-architecture.md)
- [HTTP Response Contract](../05-api/http-response-contract.md)
