# Módulo de Autenticación - Documentación

## Descripción General

El módulo de autenticación implementa un sistema completo de registro, login y gestión de identidad usando **CQRS (Command Query Responsibility Segregation)** con **JWT** para autenticación stateless.

## Arquitectura

### Stack Tecnológico
- **@nestjs/cqrs** - Patrón CQRS
- **@nestjs/jwt** - Generación y validación de tokens JWT
- **@nestjs/passport** - Autenticación
- **passport-jwt** - Estrategia JWT
- **bcrypt** - Hash de contraseñas

### Estructura del Módulo

```
src/auth/
├── http/
│   ├── controllers/
│   │   ├── register-user.controller.ts
│   │   ├── login.controller.ts
│   │   ├── get-current-user.controller.ts
│   │   └── index.ts
│   ├── requests/
│   │   ├── register.request.dto.ts
│   │   ├── login.request.dto.ts
│   │   └── index.ts
│   ├── responses/
│   │   ├── user.response.dto.ts
│   │   ├── login.response.dto.ts
│   │   └── index.ts
│   ├── decorators/
│   │   ├── current-user.decorator.ts
│   │   └── index.ts
│   └── guards/
│       ├── jwt-auth.guard.ts
│       └── index.ts
├── commands/
│   ├── register-user/
│   │   ├── register-user.command.ts
│   │   └── register-user.handler.ts
│   └── login/
│       ├── login.command.ts
│       └── login.handler.ts
├── queries/
│   └── get-current-user/
│       ├── get-current-user.query.ts
│       └── get-current-user.handler.ts
├── services/
│   ├── password-hasher.service.ts
│   └── token.service.ts
├── strategies/
│   └── jwt.strategy.ts
├── interfaces/
│   └── authenticated-user.interface.ts
├── auth.module.ts
├── index.ts
└── README.md
```

## Endpoints

### 1. Registro de Usuario

**POST** `/api/auth/register`

Crea un nuevo usuario y retorna su información.

**Request Body:**
```json
{
  "firstName": "Juan",
  "lastName": "Pérez",
  "email": "juan@example.com",
  "password": "password123"
}
```

**Response:** (201 Created)
```json
{
  "id": "uuid",
  "firstName": "Juan",
  "lastName": "Pérez",
  "fullName": "Juan Pérez",
  "email": "juan@example.com",
  "createdAt": "2026-03-13T10:00:00.000Z"
}
```

**Validaciones:**
- `firstName`: mínimo 2 caracteres, máximo 100
- `lastName`: mínimo 2 caracteres, máximo 100
- `email`: formato válido, único en el sistema
- `password`: mínimo 6 caracteres

**Errores:**
- `400 Bad Request` - Datos de entrada inválidos
- `409 Conflict` - El email ya está registrado

---

### 2. Inicio de Sesión

**POST** `/api/auth/login`

Autentica a un usuario existente y retorna un token de acceso.

**Request Body:**
```json
{
  "email": "juan@example.com",
  "password": "password123"
}
```

**Response:** (200 OK)
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Errores:**
- `401 Unauthorized` - Credenciales inválidas (email no existe o contraseña incorrecta)

---

### 3. Obtener Usuario Actual

**GET** `/api/auth/me`

Retorna la información del usuario autenticado.

**Headers:**
```
Authorization: Bearer {accessToken}
```

**Response:** (200 OK)
```json
{
  "id": "uuid",
  "firstName": "Juan",
  "lastName": "Pérez",
  "fullName": "Juan Pérez",
  "email": "juan@example.com",
  "createdAt": "2026-03-13T10:00:00.000Z"
}
```

**Errores:**
- `401 Unauthorized` - Token inválido, expirado o no proporcionado
- `404 Not Found` - Usuario no encontrado

---

## Flujo CQRS

### Registro (Command)

1. **AuthController** recibe `RegisterDto`
2. Crea `RegisterUserCommand` con los datos
3. **CommandBus** ejecuta `RegisterUserHandler`
4. **RegisterUserHandler**:
   - Normaliza el email (lowercase, trim)
   - Verifica unicidad del email
   - Hashea la contraseña con bcrypt
   - Crea el usuario en la base de datos
   - RegisterUserController** recibe `RegisterDto`
2. Crea `RegisterUserCommand` con los datos
3. **CommandBus** ejecuta `RegisterUserHandler`
4. **RegisterUserHandler**:
   - Normaliza el email (lowercase, trim)
   - Verifica unicidad del email
   - Hashea la contraseña con bcrypt
   - Crea el usuario en la base de datos
   - Retorna `UserResponseDto`

### Login (Command)

1. **LoginController** recibe `LoginDto`
2. Crea `LoginCommand` con las credenciales
3. **CommandBus** ejecuta `LoginHandler`
4. **LoginHandler**:
   - Normaliza el email
   - Busca usuario (incluyendo passwordHash)
   - Verifica contraseña con bcrypt
   - Genera JWT con TokenService
   - Retorna `LoginResponseDto` con accessToken
   - Busca usuario por ID
   - Retorna `UserResponseDto` (sin passwordHash)

---

## Servicios

### PasswordHasherService

Encapsula la lógica de hashing de contraseñas usando bcrypt.

**Métodos:**
- `hash(password: string): Promise<string>` - Hashea una contraseña
- `compare(password: string, hashedPassword: string): Promise<boolean>` - Verifica una contraseña

### TokenService

Encapsula la lógica de generación y validación de JWT.

**Métodos:**
- `generateAccessToken(payload: JwtPayload): string` - Genera un token de acceso
- `verifyToken(token: string): JwtPayload` - Verifica y decodifica un token

---

## JWT

### Payload

```typescript
{
  sub: string;        // User ID
  email: string;      // Email del usuario
  fullName: string;   // Nombre completo
  iat: number;        // Issued At (timestamp)
  exp: number;        // Expiration (timestamp)
}
```

### Configuración

Las variables de entorno necesarias en `.env`:

```env
JWT_SECRET=your-secret-key-change-in-production
JWT_EXPIRES_IN=7d
```

Por defecto, los tokens expiran en **7 días**.

---

## Guards y Decoradores

### JwtAuthGuard

Guard que protege rutas requiriendo un JWT válido.

**Uso:**
```typescript
@Get('protected')
@UseGuards(JwtAuthGuard)
async protectedRoute() {
  return { message: 'Esta ruta está protegida' };
}
```

### @CurrentUser Decorator

Extrae el usuario autenticado del request.

**Uso:**
```typescript
@Get('profile')
@UseGuards(JwtAuthGuard)
async getProfile(@CurrentUser() user: AuthenticatedUser) {
  return user; // { userId, email, fullName }
}
```

---

## Seguridad

### Password Hashing
- Usa bcrypt con 10 rondas de salt
- El passwordHash nunca se retorna en las respuestas (campo `select: false` en la entidad)

### JWT
- Los tokens son stateless (no se almacenan en DB)
- Firmados con HS256
- Incluyen tiempo de expiración

### Validaciones
- Email normalizado (lowercase, trim)
- Validación automática de DTOs con class-validator
- Mensajes de error genéricos para login (no revelan si el email existe)

---

## Integración con Otros Módulos

Para proteger endpoints en otros módulos:

```typescript
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';

@Controller('events')
export class EventsController {
  @Post()
  @UseGuards(JwtAuthGuard)
  async createEvent(
    @CurrentUser() user: AuthenticatedUser,
    @Body() createEventDto: CreateEventDto,
  ) {
    // user.userId contiene el ID del usuario autenticado
    return this.eventsService.create(user.userId, createEventDto);
  }
}
```

---

## Testing

### Usuario de Prueba

Después de ejecutar `npm run seed:run`, puedes usar:

```json
{
  "email": "admin@evently.com",
  "password": "password123"
}
```

### Ejemplo con cURL

**Registro:**
```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Test",
    "lastName": "User",
    "email": "test@example.com",
    "password": "password123"
  }'
```

**Login:**
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@evently.com",
    "password": "password123"
  }'
```

**Obtener Usuario:**
```bash
curl -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN"
```

---

## Convenciones de Nomenclatura

### Request DTOs
Los DTOs de entrada HTTP siguen esta convención:
- **Nombre de clase:** Sufijo `RequestDto` (ej: `RegisterRequestDto`, `LoginRequestDto`)
- **Nombre de archivo:** `*.request.dto.ts` (ej: `register.request.dto.ts`, `login.request.dto.ts`)
- **Ubicación:** `http/requests/`

**Aporte:**
- Claridad semántica: El nombre ya indica que es entrada HTTP
- Evita confusión con payloads de command/query o entidades
- Facilita búsqueda y navegación en el proyecto
- Mejor onboarding para nuevos desarrolladores

### Response DTOs
Los DTOs de salida HTTP siguen esta convención:
- **Nombre de clase:** Sufijo `ResponseDto` (ej: `UserResponseDto`, `LoginResponseDto`)
- **Nombre de archivo:** `*.response.dto.ts` (ej: `user.response.dto.ts`, `login.response.dto.ts`)
- **Ubicación:** `http/responses/`

**Aporte:**
- Explicita que el contrato es de salida HTTP
- Diferencia clara con Result o Read Models de aplicación
- Mantiene consistencia con la convención de Request
- Reduce riesgo de reutilización incorrecta entre capas

### Command/Query Payloads
Los contratos internos de aplicación:
- **Nombre:** Sufijo `Payload` (ej: `RegisterUserCommandPayload`, `LoginCommandPayload`)
- **Ubicación:** Co-localizados con el command/query
- **No dependen de HTTP:** Pueden evolucionar independientemente de los endpoints

Esta separación permite que la capa de aplicación no conozca detalles del transporte HTTP.

---

## Próximos Pasos

El módulo Auth está listo para ser usado. Los próximos módulos a implementar son:

1. **EventsModule** - CRUD de eventos (protegido con JwtAuthGuard)
2. **GuestsModule** - Gestión de invitados
3. **RsvpModule** - Sistema de confirmaciones
4. **PublicModule** - Endpoints públicos sin autenticación

Todos estos módulos pueden reutilizar `JwtAuthGuard` y `@CurrentUser` para autorización.
