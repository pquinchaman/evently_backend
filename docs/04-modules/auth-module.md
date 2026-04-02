# Auth Module

Este documento es la fuente canónica del módulo de autenticación.

## Propósito

El módulo `auth` concentra el registro de usuarios, login, refresh tokens y obtención del usuario autenticado.

## Alcance actual

### Endpoints implementados

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/refresh`
- `GET /api/auth/me`

### Infraestructura activa

- JWT para autenticación
- Passport para estrategia HTTP
- refresh tokens con rotación
- CQRS para commands y queries

## Estructura del módulo

```text
src/auth/
├── commands/
├── queries/
├── http/
│   ├── controllers/
│   ├── requests/
│   └── responses/
├── services/
├── strategies/
├── auth.module.ts
└── index.ts
```

## Flujo funcional

### Register

1. Recibe datos básicos del usuario.
2. Normaliza email.
3. Valida unicidad.
4. Hashea contraseña.
5. Persiste usuario.

### Login

1. Valida credenciales.
2. Genera access token.
3. Genera refresh token.
4. Registra sesión persistida.

### Refresh

1. Verifica firma del refresh token.
2. Busca la sesión por `sessionId`.
3. Compara el token contra su hash persistido.
4. Rota la sesión y emite nuevos tokens.

### Current user

1. Usa `JwtAuthGuard`.
2. Extrae el usuario autenticado con `CurrentUser`.
3. Ejecuta query de lectura del usuario actual.

## Modelo de sesiones

La tabla `auth_sessions` permite:

- expiración de refresh tokens
- revocación de sesiones
- rotación segura
- trazabilidad de uso

## Límites del módulo

### Lo que pertenece a auth

- casos de uso de autenticación
- generación y validación de tokens
- persistencia de sesiones
- estrategia JWT

### Lo que no pertenece a auth

- guard y decorator reutilizable para otros módulos
- interfaces transversales de seguridad HTTP

Eso vive en [Security Conventions](../02-architecture/security-conventions.md).

## Decisiones relevantes

1. Los refresh tokens se almacenan como hash, no en texto plano.
2. Los refresh tokens rotan en cada renovación.
3. Los endpoints protegidos aceptan solo access tokens.
4. El módulo sigue CQRS y no mezcla handlers con controllers.

## Referencias

- [Estado de implementación](../07-status/implementation-status.md)
- [Security Conventions](../02-architecture/security-conventions.md)
- [Arquitectura de módulos](../02-architecture/module-architecture.md)
- [HTTP Response Contract](../05-api/http-response-contract.md)
