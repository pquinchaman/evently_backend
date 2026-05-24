# ADR-004: Timeline de actividad de evento — arquitectura asincrónica con EventBus

## Estado

Aprobado

## Contexto

Evently necesita registrar todo lo que sucede dentro del ciclo de vida de un evento para que el organizador pueda:

- Ver una bitácora cronológica de acciones (creación, actualizaciones, cambios de estado).
- Auditar quién hizo qué y cuándo.
- Reconstruir el contexto histórico de un evento sin depender de la memoria del usuario.

Se evaluaron tres patrones de la industria:

| Patrón | Costo | Cuándo conviene |
|---|---|---|
| **Audit Log** clásico (before/after por columna) | Bajo | Compliance, trazabilidad técnica |
| **Activity Timeline / Activity Feed** | Bajo-medio | Lectura humana en UI |
| **Event Sourcing** completo | Alto | Sistemas con réplicas, undo, proyecciones múltiples |

El uso real en Evently es la lectura humana en la UI del organizador. El Activity Timeline encaja sin pagar la complejidad de Event Sourcing.

## Decisión

Implementar un Activity Timeline persistido en una tabla dedicada `event_activity`, alimentado de forma **asincrónica vía `EventBus` de NestJS** desde hooks en los handlers base (`CreateEntityHandler`, `UpdateEntityHandler`).

### Resumen del flujo

1. Los handlers concretos (`CreateEventHandler`, `UpdateEventHandler`, etc.) declaran de forma **opcional y declarativa** qué loguear, sobreescribiendo `buildActivityLogConfig()`.
2. Los handlers base, después de persistir, publican un evento de dominio (`EntityCreatedEvent` / `EntityUpdatedEvent`).
3. Listeners únicos (`EntityCreatedActivityHandler`, `EntityUpdatedActivityHandler`) consumen esos eventos, calculan los `changes` cuando aplica, y escriben en `event_activity`.
4. La escritura del log usa el **mismo `EntityManager`** que el comando de origen → **atomicidad transaccional preservada**.

### Por qué async (EventBus) y no llamada directa

- Los handlers concretos no conocen ni `EventActivityLogService` ni el concepto de timeline.
- Los handlers base tampoco conocen el servicio — sólo publican un evento genérico.
- Agregar nuevas reacciones a un cambio (push notifications, emails) no requiere tocar handlers de negocio: basta con sumar otro `@EventsHandler`.

### Sobre la atomicidad (clarificación post-implementación)

Durante Fase 3 se confirmó empíricamente que **`EventBus.publish()` de NestJS CQRS no espera handlers async**. Despacha en el mismo call stack, pero los `handle()` async se ejecutan en microtasks que el publisher no `await`-ea. Esto significa:

- El `EntityManager` se propaga al listener para que la inserción ocurra dentro de la transacción original.
- Pero si el listener arroja, el error **no llega** al `UpdateEntityHandler.execute()` ni al controller: el comando ya retornó.
- En consecuencia, **la atomicidad estricta no está garantizada**: una falla del listener deja la operación de negocio commiteada y el log perdido.

Para Evently B2C de bajo volumen, este trade-off es aceptable. Mitigaciones implementadas:

- Los listeners hacen `try/catch` y registran el error con `Logger.error()` para auditoría.
- El `EntityManager` se sigue pasando para minimizar la ventana de inconsistencia (cuando la TX se cierra, el insert del log ya está en ella si todo va bien).

**Cuándo revisitar:** si las pérdidas de logs se vuelven medibles o si la atomicidad legal/compliance se vuelve requisito, evaluar:

1. Migrar a llamada directa a `EventActivityLogService` desde el base handler (acopla más, pero garantiza atomicidad).
2. Implementar transactional outbox + cola durable (más infra, true async durable).

## Alternativas descartadas

### Sync directo en cada command handler

- Pro: trivial de implementar.
- Contra: ensucia cada handler con conocimiento del logger. Rompe el principio de responsabilidad única. Se descartó porque el patrón se va a aplicar en 10+ handlers.

### Sync delegando al base handler (hook con llamada directa)

- Pro: atomicidad garantizada, base handler hace el trabajo, handlers concretos limpios.
- Contra: el base handler acopla la infraestructura CQRS compartida (`shared/cqrs`) al feature de timeline. Se descartó para evitar dependencias inversas.

### Async con cola durable (BullMQ, SQS)

- Pro: el log nunca bloquea la operación de negocio.
- Contra: infraestructura adicional, eventual consistency con riesgo de pérdida si el broker falla, complejidad innecesaria al volumen actual.
- Decisión: si el volumen lo justifica más adelante, migrar es una refactorización aislada al `EntityCreatedActivityHandler` / `EntityUpdatedActivityHandler`.

### Event Sourcing completo

- Pro: máxima trazabilidad, replay, proyecciones múltiples.
- Contra: cambio de paradigma de persistencia, esfuerzo desproporcionado al problema. Descartado.

### TypeORM EventSubscriber (lifecycle hooks de la entidad)

- Pro: cero código en los handlers.
- Contra: no distingue acciones de negocio (publicar vs actualizar status), no tiene contexto de actor sin AsyncLocalStorage. Descartado por pérdida de semántica.

## Consecuencias

### Positivas

- Los handlers de negocio mantienen una sola responsabilidad.
- Sumar reacciones nuevas a cambios no toca código existente.
- La atomicidad transaccional protege contra inconsistencias entre evento y log.
- La infraestructura `shared/cqrs` se mantiene libre de dependencias del feature.

### Negativas / a vigilar

- **Sin atomicidad estricta**: si el listener arroja, el comando origen ya retornó. El log se pierde silenciosamente (sólo queda traza en `Logger.error`). Requiere monitoreo del log de aplicación para detectar pérdidas.
- Los hooks de los handlers base agregan una rama de ejecución más: las pruebas del base deben cubrir tanto el camino con `declareActivity` definido como sin él.

## Referencias

- [Activity Timeline Domain](../../03-domain/activity-timeline-domain.md)
- [Activity Timeline Module](../../04-modules/activity-timeline-module.md)
- [Plan de implementación](../../07-status/activity-timeline-implementation-plan.md)
- [CQRS Conventions](../cqrs-conventions.md)
