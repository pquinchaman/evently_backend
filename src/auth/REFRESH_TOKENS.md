# Sistema de Refresh Tokens - Evently Backend

## Descripción General

El módulo de autenticación ahora soporta **refresh tokens** con rotación automática para mejorar la seguridad. El sistema implementa sesiones persistidas que permiten:

- Tokens de acceso de corta duración (15 minutos por defecto)
- Tokens de refresco de larga duración (7 días por defecto)
- Rotación automática de refresh tokens
- Revocación de sesiones
- Detección de reuso de tokens
- Trazabilidad de sesiones

## Arquitectura

### Tabla auth_sessions

La tabla `auth_sessions` almacena las sesiones activas y permite gestionar refresh tokens de forma segura:

```
- id: Identificador único de la sesión (UUID)
- user_id: Usuario asociado
- refresh_token_hash: Hash del refresh token (bcrypt)
- expires_at: Fecha de expiración
- revoked_at: Fecha de revocación (si aplica)
- replaced_by_session_id: ID de la sesión que reemplazó esta (para rotación)
- last_used_at: Última vez que se usó el refresh token
- user_agent: User agent del cliente (opcional)
- ip_address: IP del cliente (opcional)
- created_at: Fecha de creación
- updated_at: Fecha de última actualización
```

### Tipos de Tokens

**Access Token:**
- Duración: 15 minutos (configurable vía `JWT_ACCESS_EXPIRES_IN`)
- Payload: `{ sub, email, fullName, sessionId, tokenType: 'access' }`
- Propósito: Autenticación de requests a endpoints protegidos

**Refresh Token:**
- Duración: 7 días (configurable vía `JWT_REFRESH_EXPIRES_IN`)
- Payload: `{ sub, sessionId, tokenType: 'refresh' }`
- Propósito: Renovación de access tokens
- Seguridad: Hash almacenado en BD, rotación automática

## Endpoints

### POST /api/auth/login

Autentica a un usuario y retorna tokens.

**Request:**
```json
{
  "email": "usuario@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "accessToken": "eyJhbGc...",
  "refreshToken": "eyJhbGc...",
  "expiresIn": 900
}
```

### POST /api/auth/refresh

Renueva el access token usando un refresh token válido.

**Request:**
```json
{
  "refreshToken": "eyJhbGc..."
}
```

**Response:**
```json
{
  "accessToken": "eyJhbGc...",
  "refreshToken": "eyJhbGc...",
  "expiresIn": 900
}
```

**Comportamiento:**
- El refresh token anterior se invalida automáticamente
- Se genera un nuevo refresh token
- Se genera un nuevo access token
- La operación es transaccional

### GET /api/auth/me

Obtiene información del usuario autenticado (requiere access token).

**Headers:**
```
Authorization: Bearer <accessToken>
```

**Response:**
```json
{
  "id": "uuid",
  "firstName": "Juan",
  "lastName": "Pérez",
  "fullName": "Juan Pérez",
  "email": "juan@example.com",
  "createdAt": "2026-03-14T10:00:00.000Z"
}
```

## Flujo de Autenticación

### 1. Login Inicial

```
Cliente → POST /auth/login
         ↓
    Validar credenciales
         ↓
    Crear sesión en BD
         ↓
    Generar access + refresh tokens
         ↓
    ← Retornar ambos tokens
```

### 2. Acceso a Recursos Protegidos

```
Cliente → GET /auth/me (con access token)
         ↓
    JwtStrategy valida token
         ↓
    Verificar tokenType = 'access'
         ↓
    ← Retornar recurso
```

### 3. Renovación de Token

```
Cliente → POST /auth/refresh (con refresh token)
         ↓
    Verificar firma JWT
         ↓
    Buscar sesión por sessionId
         ↓
    Comparar hash del token
         ↓
    Validar no revocado ni expirado
         ↓
    [TRANSACCIÓN]
    - Marcar sesión anterior como revocada
    - Crear nueva sesión
    - Generar nuevos tokens
         ↓
    ← Retornar nuevos tokens
```

## Seguridad

### Rotación de Tokens

Cada vez que se usa un refresh token, se invalida y se genera uno nuevo. Esto mitiga el riesgo de:
- Robo de tokens
- Replay attacks
- Tokens filtrados

### Detección de Reuso

Si se intenta usar un refresh token ya reemplazado, el sistema:
1. Detecta que el hash no coincide
2. Revoca la sesión inmediatamente
3. Retorna error 401

Esto indica un posible compromiso de seguridad.

### Almacenamiento Seguro

- Los refresh tokens se almacenan como hash bcrypt (no en texto plano)
- Solo se puede validar un refresh token comparando con el hash
- Los access tokens no se almacenan (son stateless JWT)

### Separación de Responsabilidades

- Access tokens: Solo para autenticación de requests
- Refresh tokens: Solo para renovación de access tokens
- JwtStrategy rechaza refresh tokens en endpoints protegidos

## Configuración

### Variables de Entorno

```env
# JWT Access Token (corta duración)
JWT_SECRET=your-secret-key-change-in-production
JWT_ACCESS_EXPIRES_IN=15m

# JWT Refresh Token (larga duración)
JWT_REFRESH_EXPIRES_IN=7d
```

### Formatos de Expiración Soportados

- `m`: minutos (ej: `15m` = 15 minutos)
- `h`: horas (ej: `2h` = 2 horas)
- `d`: días (ej: `7d` = 7 días)

### Recomendaciones

- **Access Token:** 15-30 minutos
- **Refresh Token:** 7-30 días
- Usar valores más cortos para aplicaciones de alta seguridad
- Usar valores más largos para mejor experiencia de usuario

## Migración

### Ejecutar Migración de Base de Datos

```bash
npm run migration:run
```

Esto creará la tabla `auth_sessions` con índices apropiados.

### Compatibilidad con Código Existente

El sistema es **retrocompatible**:
- Endpoints existentes (`/auth/login`, `/auth/me`) siguen funcionando
- La respuesta de login ahora incluye `refreshToken` y `expiresIn` adicionales
- Los access tokens actuales siguen siendo válidos

## Casos de Uso Avanzados

### Logout (Futuro)

Para implementar logout, crear un endpoint que revoque la sesión:

```typescript
// POST /auth/logout
await sessionRepository.update(
  { id: sessionId },
  { revokedAt: new Date() }
);
```

### Multi-dispositivo

El sistema actual soporta múltiples sesiones por usuario. Cada login crea una nueva sesión independiente.

### Limpieza de Sesiones Expiradas

Se recomienda implementar un job programado para limpiar sesiones expiradas:

```typescript
await sessionRepository.delete({
  expiresAt: LessThan(new Date())
});
```

## Errores Comunes

### 401 - "Refresh token inválido o expirado"

**Causas:**
- Token con firma inválida
- Token expirado
- Token mal formado

**Solución:** Solicitar login nuevamente

### 401 - "Sesión no encontrada"

**Causas:**
- Sesión eliminada de BD
- SessionId inválido

**Solución:** Solicitar login nuevamente

### 401 - "La sesión ha sido revocada"

**Causas:**
- Logout previo
- Detección de reuso de token
- Revocación manual

**Solución:** Solicitar login nuevamente

### 401 - "Solo se permiten access tokens para autenticación"

**Causas:**
- Intentar usar refresh token en endpoint protegido

**Solución:** Usar el access token correcto en el header `Authorization`

## Testing

### Ejemplo con cURL

```bash
# 1. Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"usuario@example.com","password":"password123"}'

# Response: { accessToken, refreshToken, expiresIn }

# 2. Acceder a recurso protegido
curl -X GET http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer <accessToken>"

# 3. Renovar token
curl -X POST http://localhost:3000/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refreshToken":"<refreshToken>"}'
```

## Próximas Mejoras

- [ ] Endpoint de logout explícito
- [ ] Endpoint para listar sesiones activas del usuario
- [ ] Endpoint para revocar todas las sesiones
- [ ] Job programado para limpieza de sesiones expiradas
- [ ] Captura de user_agent e ip_address en login/refresh
- [ ] Notificaciones de nuevos logins
