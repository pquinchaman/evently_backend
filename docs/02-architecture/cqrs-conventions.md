# CQRS Conventions

Este documento define la referencia canónica de la infraestructura CQRS compartida.

## Propósito

`shared/cqrs` existe para reducir repetición en handlers y mantener reglas comunes de acceso, validación y transaccionalidad.

## Alcance

Incluye:

- handlers base para commands
- handlers base para queries
- excepciones compartidas
- contrato de paginación reexportado por conveniencia

## Principios

1. Los controllers disparan commands o queries, no lógica de negocio directa.
2. Los handlers concretos viven en cada feature module.
3. `shared/cqrs` contiene infraestructura reutilizable, no casos de uso finales del dominio.
4. La lógica HTTP no debe contaminar handlers de aplicación.

## Cuándo usar handlers base

Conviene usarlos cuando el caso de uso encaja bien en patrones estándar de:

- creación
- actualización
- búsqueda única
- búsqueda múltiple
- paginación

Si el caso de uso tiene reglas muy particulares, el módulo puede implementar su propio handler sin forzar la abstracción.

## Principio: un comando, un agregado

> **Un command handler modifica exactamente un agregado.**

Si una operación requiere efectos sobre otros agregados (ej. limpiar una relación, actualizar
una entidad de otro bounded context), esos efectos pertenecen a listeners que reaccionan
a un domain event publicado en `afterCreate` / `afterUpdate` — nunca dentro del mismo handler.

```
Handler (un agregado)
  └── save(EntidadPrincipal)
  └── eventBus.publish(DomainEvent)

DomainEvent → Listener A → modifica AgregadoB
DomainEvent → Listener B → envía notificación
```

### Por qué no en una transacción interna

Colapsar múltiples agregados en un solo handler, aunque sea envuelto en una transacción DB,
viola la separación de responsabilidades:

- Acopla implícitamente dos bounded contexts en un handler.
- Escala mal: cada nuevo efecto secundario agranda el handler.
- Dificulta el testing (requiere fixtures de múltiples agregados).

### Por qué no mediante un hook `persistEntity` en el handler base

Agregar un hook que permita envolver el `save()` en una transacción externa habilitaría
el anti-patrón desde la infraestructura compartida. Los handlers base son para un agregado.
Si se necesita coordinar más de uno, la respuesta es EventBus + listeners.

### Trade-off de atomicidad

Los side effects via listener son **eventual** (best-effort), no atómicos con la operación
principal. Esto es aceptable cuando el estado resultante de un fallo del listener es
redundante o recuperable — no corrupto. Si se requiere atomicidad estricta entre
múltiples agregados, el patrón correcto es una **Saga / Process Manager**.

Ver [ADR-007](./adr/ADR-007-one-command-one-aggregate.md) para el caso concreto que motivó
esta regla.

## Convención de Result types

Los handlers que retornan datos de dominio relevantes deben acompañarse de un archivo `<use-case>.result.ts` en la misma carpeta del command o query.

**Cuándo aplica:**

- El handler retorna datos que el caller consume (no `void`, no la entidad cruda sin semántica adicional).
- El resultado tiene significado de dominio propio más allá de ser un reflejo del payload HTTP de salida.

**Reglas:**

- El result se define como `interface` (no clase) en el mismo directorio que el handler.
- El result es el contrato de aplicación: no importa tipos de `http/responses/` ni de capas externas.
- El controller usa el result como tipo de retorno; si el serializer HTTP necesita una forma diferente, el mapeo ocurre en esa capa, no en el handler.
- Los handlers que retornan `void` o la entidad directamente para persistencia interna no requieren result file.

**Ejemplos activos:**

- `auth/commands/register-user/register-user.result.ts` — resultado del registro con metadatos de siguiente paso.
- `public/queries/get-public-invite/get-public-invite.result.ts` — datos de la invitación pública listos para serializar.

**Estructura de carpeta resultante:**

```
commands/create-event/
├── create-event.command.ts
├── create-event.handler.ts
└── create-event.result.ts   ← solo si el handler retorna datos con semántica propia
```

## Reglas de uso

### Hacer

- mantener payloads explícitos por caso de uso
- sobreescribir hooks de validación cuando aplique
- usar `EntityManager` cuando el caso lo requiera
- mantener la semántica del dominio en el módulo concreto
- definir `result.ts` cuando el handler retorna datos con significado de dominio

### No hacer

- registrar handlers base como casos de uso finales
- mezclar concerns HTTP en la capa CQRS
- abstraer por anticipación cuando el caso no se repite
- importar tipos de `http/responses/` desde un handler

## Referencia de ejemplo

El ejemplo completo de implementación sobre el módulo Event sigue disponible en [../../src/shared/cqrs/EXAMPLE.md](../../src/shared/cqrs/EXAMPLE.md).

## Contratos de activity logging

`shared/cqrs/activity-logging/` expone dos interfaces genéricas que forman el contrato entre los handlers base y el feature de timeline:

- `CreateActivityConfig` — lo que retorna `resolveActivityConfig()` en handlers de creación.
- `UpdateActivityConfig<TEntity>` — ídem para handlers de actualización; agrega `trackableFields`.

### Por qué estas interfaces no conocen el dominio

Ambas interfaces usan **exclusivamente tipos primitivos** (`string`, `null`, `Record<string, unknown>`). No importan nada de `src/domain/`. Sus nombres de campo (`actor`, `subject`, `action`) vienen del vocabulario del patrón **Activity Streams**, no de la tabla `event_activity`. El hecho de que esa tabla use las mismas columnas es consecuencia de modelar ambos sobre el mismo patrón, no de un acoplamiento directo.

### El contrato en dos capas

```
shared/cqrs/activity-logging/CreateActivityConfig     ← solo primitivos, sin imports de dominio
         ↑ extends
domain/activity/CreateEventActivityConfig              ← agrega eventId + enums tipados del dominio
```

El dominio extiende el contrato genérico y lo especializa con:
- `eventId: string` — el scope del timeline (específico de Evently).
- `action: EventActivityAction` — el enum concreto del dominio.
- `subjectType: EventActivitySubjectType` — el enum concreto del dominio.

### Qué sería una violación

Si `CreateActivityConfig` o `UpdateActivityConfig` importaran `EventActivityAction`, `EventActivitySubjectType`, o cualquier entidad de `src/domain/`, la capa compartida estaría acoplada al dominio. Hoy no lo hace — usa `action: string`, y es el dominio quien pasa el valor tipado.

### Regla general

> `shared/cqrs/activity-logging/` define el contrato en primitivos.  
> `domain/activity/` lo extiende con los tipos concretos del producto.

## Referencias

- [Arquitectura de módulos](./module-architecture.md)
- [Events Module](../04-modules/events-module.md)
- [Activity Timeline Module](../04-modules/activity-timeline-module.md)
