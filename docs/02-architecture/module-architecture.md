# Arquitectura de Módulos

Este documento define la convención vigente para organizar feature modules en Evently Backend.

## Principio general

Cada feature module declara sus propias dependencias de persistencia de forma explícita.

No se utiliza un módulo global que exporte todos los repositorios del dominio.

## Reglas

### 1. Declaración local de entidades

Cada módulo registra sus entidades usando `TypeOrmModule.forFeature()`.

### 2. Domain no es un módulo Nest

`src/domain/` contiene entidades y enums compartidos, pero no expone un `DomainModule` global.

### 3. Compartir persistencia solo cuando exista reutilización real

Solo conviene extraer un módulo compartido cuando dos o más módulos dependan del mismo paquete coherente de entidades.

### 4. Evitar repositorios implícitos

La dependencia de persistencia debe ser visible desde cada módulo funcional.

## Patrón actual

### AuthModule

- declara `UserEntity` y `AuthSessionEntity`
- concentra JWT, Passport, commands y queries de autenticación

### EventsModule

- declara `EventEntity`
- concentra commands y queries del agregado Event

## Beneficios

- dependencias visibles
- menos acoplamiento accidental
- módulos más fáciles de mantener
- menor riesgo de importar infraestructura innecesaria

## Referencias

- [ADR-001: centralización documental](./adr/ADR-001-documentation-centralization.md)
- [Estructura del proyecto](./project-structure.md)
- [Auth Module](../04-modules/auth-module.md)
- [Events Module](../04-modules/events-module.md)
