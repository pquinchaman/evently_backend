# Ejemplos de Respuestas HTTP - Antes y Después

Este documento muestra cómo cambian las respuestas HTTP con la estandarización implementada.

## POST /api/events (Crear evento)

### Antes
```json
{
  "id": "evt_123",
  "title": "Boda de Ana y Luis",
  "slug": "boda-ana-luis",
  "eventType": "WEDDING",
  "eventDate": "2026-11-21T18:00:00.000Z",
  "locationName": "Casa Blanca",
  "locationAddress": "Av. Primavera 123",
  "description": "Ceremonia y recepción",
  "rsvpEnabled": true,
  "userId": "usr_123",
  "createdAt": "2026-03-18T14:00:00.000Z"
}
```

### Después
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Event created successfully",
  "data": {
    "id": "evt_123",
    "title": "Boda de Ana y Luis",
    "slug": "boda-ana-luis",
    "eventType": "WEDDING",
    "eventDate": "2026-11-21T18:00:00.000Z",
    "locationName": "Casa Blanca",
    "locationAddress": "Av. Primavera 123",
    "description": "Ceremonia y recepción",
    "rsvpEnabled": true,
    "userId": "usr_123",
    "createdAt": "2026-03-18T14:00:00.000Z"
  },
  "timestamp": "2026-03-18T14:00:00.000Z",
  "path": "/api/events"
}
```

---

## POST /api/auth/login

### Antes
```json
{
  "accessToken": "eyJhbGc...",
  "refreshToken": "refresh_abc123",
  "expiresIn": 3600
}
```

### Después
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Login successful",
  "data": {
    "accessToken": "eyJhbGc...",
    "refreshToken": "refresh_abc123",
    "expiresIn": 3600
  },
  "timestamp": "2026-03-18T14:00:00.000Z",
  "path": "/api/auth/login"
}
```

---

## GET /api/auth/me

### Antes
```json
{
  "id": "usr_123",
  "firstName": "Ana",
  "lastName": "García",
  "fullName": "Ana García",
  "email": "ana@example.com",
  "createdAt": "2026-01-15T10:00:00.000Z"
}
```

### Después
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Current user retrieved successfully",
  "data": {
    "id": "usr_123",
    "firstName": "Ana",
    "lastName": "García",
    "fullName": "Ana García",
    "email": "ana@example.com",
    "createdAt": "2026-01-15T10:00:00.000Z"
  },
  "timestamp": "2026-03-18T14:00:00.000Z",
  "path": "/api/auth/me"
}
```

---

## POST /api/auth/register

### Antes
```json
{
  "userId": "usr_456",
  "email": "luis@example.com",
  "canLoginNow": true,
  "nextStep": "LOGIN"
}
```

### Después
```json
{
  "success": true,
  "statusCode": 201,
  "message": "User registered successfully",
  "data": {
    "userId": "usr_456",
    "email": "luis@example.com",
    "canLoginNow": true,
    "nextStep": "LOGIN"
  },
  "timestamp": "2026-03-18T14:00:00.000Z",
  "path": "/api/auth/register"
}
```

---

## Error: Validación (400)

### Antes
```json
{
  "statusCode": 400,
  "message": [
    "title should not be empty",
    "eventDate must be a valid ISO 8601 date string"
  ],
  "error": "Bad Request"
}
```

### Después
```json
{
  "success": false,
  "statusCode": 400,
  "message": "title should not be empty, eventDate must be a valid ISO 8601 date string",
  "timestamp": "2026-03-18T14:00:00.000Z",
  "path": "/api/events"
}
```

**Nota:** Si se implementa el exceptionFactory de ValidationPipe (pendiente), quedaría:

```json
{
  "success": false,
  "statusCode": 400,
  "message": "Validation failed",
  "errors": [
    {
      "field": "title",
      "message": "title should not be empty",
      "code": "VALIDATION_ERROR"
    },
    {
      "field": "eventDate",
      "message": "eventDate must be a valid ISO 8601 date string",
      "code": "VALIDATION_ERROR"
    }
  ],
  "timestamp": "2026-03-18T14:00:00.000Z",
  "path": "/api/events"
}
```

---

## Error: No autorizado (401)

### Antes
```json
{
  "statusCode": 401,
  "message": "Unauthorized"
}
```

### Después
```json
{
  "success": false,
  "statusCode": 401,
  "message": "Unauthorized",
  "timestamp": "2026-03-18T14:00:00.000Z",
  "path": "/api/auth/me"
}
```

---

## Error: Recurso no encontrado (404)

### Antes
```json
{
  "statusCode": 404,
  "message": "Event not found"
}
```

### Después
```json
{
  "success": false,
  "statusCode": 404,
  "message": "Event not found",
  "timestamp": "2026-03-18T14:00:00.000Z",
  "path": "/api/events/evt_999"
}
```

---

## Error: Error interno (500)

### Antes
```json
{
  "statusCode": 500,
  "message": "Internal Server Error"
}
```

### Después
```json
{
  "success": false,
  "statusCode": 500,
  "message": "Internal server error",
  "timestamp": "2026-03-18T14:00:00.000Z",
  "path": "/api/events"
}
```

---

## GET /api/events?page=1&limit=10 (Paginado)

**Nota:** Cuando se implemente un endpoint paginado que devuelva PaginatedResult interno.

### Antes
```json
{
  "items": [
    {
      "id": "evt_1",
      "title": "Evento 1",
      "slug": "evento-1"
    },
    {
      "id": "evt_2",
      "title": "Evento 2",
      "slug": "evento-2"
    }
  ],
  "pagination": {
    "totalItems": 42,
    "page": 1,
    "pageSize": 10,
    "totalPages": 5
  }
}
```

### Después
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": "evt_1",
      "title": "Evento 1",
      "slug": "evento-1"
    },
    {
      "id": "evt_2",
      "title": "Evento 2",
      "slug": "evento-2"
    }
  ],
  "meta": {
    "total": 42,
    "page": 1,
    "limit": 10,
    "totalPages": 5
  },
  "timestamp": "2026-03-18T14:00:00.000Z",
  "path": "/api/events?page=1&limit=10"
}
```

---

## Beneficios del Nuevo Formato

1. **Consistencia:** Todas las respuestas siguen la misma estructura
2. **success flag:** El frontend puede verificar éxito/error sin inspeccionar statusCode
3. **message:** Siempre hay un mensaje descriptivo
4. **timestamp:** Facilita debugging y logs
5. **path:** Identifica el endpoint sin depender del cliente
6. **meta separado de data:** Permite paginación sin contaminar el payload
7. **errors estructurados:** Permiten mostrar mensajes por campo en formularios

## Impacto en Frontend

```typescript
// Antes
const response = await fetch('/api/events', { ... });
const event = await response.json();
console.log(event.title); // "Boda de Ana y Luis"

// Después
const response = await fetch('/api/events', { ... });
const result = await response.json();
if (result.success) {
  console.log(result.data.title); // "Boda de Ana y Luis"
  console.log(result.message); // "Event created successfully"
} else {
  console.error(result.message);
  result.errors?.forEach(err => {
    console.error(`${err.field}: ${err.message}`);
  });
}
```

## Próximos Pasos

1. ✅ Interfaces y contratos definidos
2. ✅ Interceptor global implementado
3. ✅ Exception filter global implementado
4. ✅ Decorador SuccessMessage creado
5. ✅ Endpoints auth y events actualizados
6. ⏳ Mejorar ValidationPipe con exceptionFactory
7. ⏳ Documentar en Swagger/OpenAPI
8. ⏳ Ajustar tests e2e
9. ⏳ Actualizar frontend para consumir nuevo formato
