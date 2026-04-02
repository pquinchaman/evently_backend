# Security Conventions

Este documento define la referencia canónica de los componentes transversales de seguridad HTTP.

## Propósito

`shared/security` contiene utilidades reutilizables para proteger endpoints y acceder al usuario autenticado.

No contiene los casos de uso de autenticación, que viven en el módulo `auth`.

## Componentes principales

### JwtAuthGuard

Protege endpoints que requieren un access token válido.

### CurrentUser

Extrae el usuario autenticado ya validado por el guard.

### AuthenticatedUser

Representa el usuario disponible en el request autenticado.

### TokenType

Distingue access tokens y refresh tokens.

## Reglas

1. Los módulos funcionales consumen `shared/security`, no implementan guards JWT propios salvo necesidad real.
2. La validación criptográfica de tokens vive en `auth`.
3. Los endpoints protegidos aceptan solo access tokens.
4. `shared/security` no debe incorporar lógica de negocio de login o refresh.

## Relación con auth

- `auth` provee la estrategia y la infraestructura de autenticación.
- `shared/security` provee la interfaz de consumo para el resto de módulos.

## Referencias

- [Auth Module](../04-modules/auth-module.md)
- [Arquitectura de módulos](./module-architecture.md)
