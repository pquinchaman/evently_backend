# Shared Security

Capa compartida de seguridad HTTP para todos los módulos de la aplicación.

## 📋 Propósito

Este módulo contiene las piezas reutilizables de seguridad que cualquier feature module puede consumir para proteger sus endpoints y acceder al usuario autenticado. No contiene lógica de negocio de autenticación (login, register, refresh), que vive en el módulo `auth`.

## 🏗️ Estructura

```
shared/security/
├── guards/
│   ├── jwt-auth.guard.ts
│   └── index.ts
├── decorators/
│   ├── current-user.decorator.ts
│   └── index.ts
├── interfaces/
│   ├── authenticated-user.interface.ts
│   └── index.ts
├── enums/
│   ├── token-type.enum.ts
│   └── index.ts
└── index.ts
```

## 🎯 Componentes

### Guards

#### JwtAuthGuard
Guard que protege endpoints requiriendo un JWT válido en el header `Authorization: Bearer <token>`.

**Uso:**
```typescript
import { JwtAuthGuard } from '@shared/security';

@Controller('events')
@UseGuards(JwtAuthGuard)
export class EventsController {
    // Todos los endpoints de este controller están protegidos
}
```

### Decorators

#### @CurrentUser
Decorador que inyecta el usuario autenticado en parámetros de controller.

**Uso:**
```typescript
import { CurrentUser, AuthenticatedUser } from '@shared/security';

@Get()
async getMyEvents(@CurrentUser() user: AuthenticatedUser) {
    return this.eventsService.findByUserId(user.userId);
}
```

### Interfaces

#### AuthenticatedUser
Representa el usuario autenticado disponible en el request después de pasar por `JwtAuthGuard`.

**Propiedades:**
- `userId: string` - ID del usuario autenticado
- `email: string` - Email del usuario
- `fullName: string` - Nombre completo del usuario
- `sessionId?: string` - ID de la sesión de autenticación (opcional)

#### AccessTokenPayload
Payload completo que viaja dentro de un access token JWT.

**Propiedades:**
- `sub: string` - ID del usuario (subject)
- `email: string` - Email del usuario
- `fullName: string` - Nombre completo
- `sessionId: string` - ID de sesión
- `tokenType: TokenType.ACCESS` - Tipo de token (siempre ACCESS)
- `iat?: number` - Timestamp de emisión
- `exp?: number` - Timestamp de expiración

#### RefreshTokenPayload
Payload que viaja dentro de un refresh token JWT (más reducido que access).

**Propiedades:**
- `sub: string` - ID del usuario
- `sessionId: string` - ID de sesión
- `tokenType: TokenType.REFRESH` - Tipo de token (siempre REFRESH)
- `iat?: number` - Timestamp de emisión
- `exp?: number` - Timestamp de expiración

### Enums

#### TokenType
Enum que define los tipos de tokens JWT soportados.

**Valores:**
- `ACCESS = 'access'` - Token de acceso para autenticar requests
- `REFRESH = 'refresh'` - Token de refresco para renovar access tokens

## 🚀 Uso en Feature Modules

### Proteger un endpoint

```typescript
import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';

@Controller('events')
export class EventsController {
    @Get('my-events')
    @UseGuards(JwtAuthGuard)
    async getMyEvents(@CurrentUser() user: AuthenticatedUser) {
        return {
            message: `Eventos de ${user.fullName}`,
            userId: user.userId,
        };
    }
}
```

### Proteger todo un controller

```typescript
import { Controller, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../../shared/security';

@Controller('events')
@UseGuards(JwtAuthGuard)
export class EventsController {
    // Todos los endpoints requieren autenticación
}
```

## ⚙️ Configuración requerida

Para que `JwtAuthGuard` funcione, la aplicación debe tener:

1. **JwtStrategy registrada:** El módulo `auth` se encarga de registrar la strategy JWT con Passport.
2. **AuthModule importado en app:** `AppModule` debe importar `AuthModule` para que la strategy esté disponible globalmente.
3. **Variables de entorno:** `JWT_SECRET` configurado en el `.env`.

Estos requisitos ya están configurados por el módulo `auth`. Los feature modules solo necesitan importar desde `shared/security` y usar los componentes.

## 🔗 Relación con AuthModule

**Separación de responsabilidades:**

- **shared/security:** Proporciona herramientas para consumir seguridad (guard, decorator, interfaces)
- **auth module:** Proporciona la infraestructura de seguridad (strategy, passport, JWT) y casos de uso de autenticación (login, register, refresh)

**Dependencias:**
- `shared/security` no depende de `auth`
- `auth` usa `shared/security` para sus propios endpoints protegidos
- Otros módulos (events, guests, rsvps) solo dependen de `shared/security`

## 📦 Exports

Todo el contenido de `shared/security` se exporta mediante barrels para facilitar imports:

```typescript
// Importar múltiples componentes
import { 
    JwtAuthGuard, 
    CurrentUser, 
    AuthenticatedUser,
    TokenType 
} from '@shared/security';
```

## 🛡️ Seguridad

- El guard valida tokens JWT usando la configuración de `auth`
- La strategy JWT valida que el token sea de tipo ACCESS (no acepta REFRESH tokens)
- El decorador solo extrae información ya validada por el guard
- No se exponen secretos ni lógica de validación criptográfica (vive en `auth`)

## 📝 Notas

- Si en el futuro necesitas roles, permisos o guards adicionales, agrégalos aquí
- Este módulo NO es un Nest Module (no tiene `@Module()`), es solo una colección de utilidades compartidas
- La validación JWT real ocurre en `auth/strategies/jwt.strategy.ts`
