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

## Reglas de uso

### Hacer

- mantener payloads explícitos por caso de uso
- sobreescribir hooks de validación cuando aplique
- usar `EntityManager` cuando el caso lo requiera
- mantener la semántica del dominio en el módulo concreto

### No hacer

- registrar handlers base como casos de uso finales
- mezclar concerns HTTP en la capa CQRS
- abstraer por anticipación cuando el caso no se repite

## Referencia de ejemplo

El ejemplo completo de implementación sobre el módulo Event sigue disponible en [../../src/shared/cqrs/EXAMPLE.md](../../src/shared/cqrs/EXAMPLE.md).

## Referencias

- [Arquitectura de módulos](./module-architecture.md)
- [Events Module](../04-modules/events-module.md)
