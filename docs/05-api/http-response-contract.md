# HTTP Response Contract

Este documento define la fuente canónica del contrato HTTP uniforme del backend.

## Principio central

La estandarización ocurre en el borde HTTP, no en la capa de aplicación.

- commands y queries devuelven resultados de negocio
- handlers no conocen HTTP
- controllers devuelven DTOs específicos
- interceptor y filter global transforman la salida al contrato uniforme

## Respuesta de éxito

```json
{
  "success": true,
  "statusCode": 201,
  "message": "Event created successfully",
  "data": {},
  "meta": {},
  "timestamp": "2026-03-18T14:00:00.000Z",
  "path": "/api/events"
}
```

## Respuesta de error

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

## Componentes de infraestructura

### Contrato HTTP

Ubicado en `src/shared/http/interfaces`.

### Decorador

`SuccessMessage` define el mensaje de éxito por endpoint.

### Interceptor global

`HttpResponseInterceptor` envuelve respuestas exitosas y traduce paginación interna a formato HTTP.

### Exception filter global

`HttpExceptionFilter` normaliza errores y agrega metadata común.

## Reglas

1. Los controllers siguen devolviendo DTOs de transporte.
2. El wrapper uniforme se aplica en infraestructura global.
3. La paginación interna se expone como `data + meta`.
4. Los mensajes de éxito deben definirse con `SuccessMessage` cuando el endpoint lo requiera.
5. Los errores de validación, negocio e inesperados se normalizan al mismo envelope.

## Paginación

### Contrato interno

La aplicación puede devolver `PaginatedResult<T>` con `items` y `pagination`.

### Contrato HTTP

El borde lo transforma a:

- `data`
- `meta.total`
- `meta.page`
- `meta.limit`
- `meta.totalPages`

## Beneficios

- consistencia total para frontend
- menor boilerplate en controllers
- mejor observabilidad con `timestamp` y `path`
- separación limpia entre aplicación y transporte

## Referencias

- [Ejemplos de respuestas HTTP](./http-response-examples.md)
- [Auth Module](../04-modules/auth-module.md)
- [Events Module](../04-modules/events-module.md)
