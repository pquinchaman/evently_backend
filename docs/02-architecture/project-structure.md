# Estructura del Proyecto

Este documento describe la estructura real del backend y el rol de sus carpetas principales.

## Propósito

- Explicar cómo se organiza el código hoy.
- Diferenciar carpetas técnicas de módulos Nest.
- Servir como referencia estructural canónica durante la migración documental.

## Estructura principal

```text
evently_backend/
├── docs/                    # Documentación operativa y técnica vigente
├── src/
│   ├── auth/                # Módulo de autenticación
│   ├── events/              # Módulo de eventos
│   ├── domain/              # Modelo compartido, no módulo Nest
│   ├── shared/              # Infraestructura transversal compartida
│   ├── database/            # Migraciones y seeders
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

Módulo funcional para creación, actualización y listado paginado de eventos.

### src/domain

Carpeta técnica para entidades y enums compartidos.

No es un módulo Nest y no debe usarse como exportador global de repositorios.

### src/shared

Infraestructura transversal reutilizable.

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
2. `domain/` y `database/` son carpetas técnicas, no módulos Nest globales.
3. La documentación operativa se centraliza en `docs/`.

## Estado de transición

Este documento es la referencia canónica de estructura del backend a partir de la migración documental.
