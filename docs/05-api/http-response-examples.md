# HTTP Response Examples

Este documento contiene ejemplos representativos del contrato HTTP uniforme.

## POST /api/events

### Después

```json
{
  "success": true,
  "statusCode": 201,
  "message": "Event created successfully",
  "data": {
    "id": "evt_123",
    "title": "Boda de Ana y Luis",
    "slug": "boda-ana-luis"
  },
  "timestamp": "2026-03-18T14:00:00.000Z",
  "path": "/api/events"
}
```

## POST /api/auth/login

### Después

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Login successful",
  "data": {
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc...",
    "expiresIn": 3600
  },
  "timestamp": "2026-03-18T14:00:00.000Z",
  "path": "/api/auth/login"
}
```

## GET /api/auth/me

### Después

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Current user retrieved successfully",
  "data": {
    "id": "usr_123",
    "email": "ana@example.com"
  },
  "timestamp": "2026-03-18T14:00:00.000Z",
  "path": "/api/auth/me"
}
```

## Error de validación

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
    }
  ],
  "timestamp": "2026-03-18T14:00:00.000Z",
  "path": "/api/events"
}
```

## Error 401

```json
{
  "success": false,
  "statusCode": 401,
  "message": "Unauthorized",
  "timestamp": "2026-03-18T14:00:00.000Z",
  "path": "/api/auth/me"
}
```

## Error 404

```json
{
  "success": false,
  "statusCode": 404,
  "message": "Event not found",
  "timestamp": "2026-03-18T14:00:00.000Z",
  "path": "/api/events/evt_999"
}
```

## Respuesta paginada

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Events retrieved successfully",
  "data": [
    {
      "id": "evt_1",
      "title": "Evento 1"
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

## Referencias

- [HTTP Response Contract](./http-response-contract.md)
- [Estado de implementación](../07-status/implementation-status.md)
