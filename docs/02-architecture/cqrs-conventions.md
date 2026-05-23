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

## Referencias

- [Arquitectura de módulos](./module-architecture.md)
- [Events Module](../04-modules/events-module.md)
