# HTTP Response Contract

Este documento define la fuente canónica del contrato HTTP uniforme del backend.

## Principio central

La estandarización ocurre en el borde HTTP, no en la capa de aplicación.

- commands y queries devuelven resultados de negocio
- handlers no conocen HTTP
- controllers devuelven DTOs específicos
- interceptor y filter global transforman la salida al contrato uniforme

## Políticas de respuesta exitosa

El backend soporta dos modos oficiales de respuesta exitosa:

### 1. Envelope (modo por defecto)

Envuelve el resultado en `ApiSuccessResponse` con metadata uniforme.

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

**Cuándo usar:**
- Endpoints que devuelven recursos (GET, POST con representación)
- Operaciones de consulta
- Cuando el frontend necesita el resultado en la misma respuesta

**Decorador:** `@SuccessMessage('mensaje')`

### 2. No Content (204)

Responde con 204 No Content sin body.

**Respuesta HTTP:**
- Status: 204 No Content
- Body: vacío (sin envelope)

**Cuándo usar:**
- Comandos de actualización donde el frontend navega tras guardar
- Comandos de eliminación (DELETE)
- Acciones de toggle o cambio de estado sin necesidad de refrescar recurso

**Decorador:** `@NoContentSuccess()`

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

### Interfaces

Ubicadas en `src/shared/http/interfaces`:

- `ApiSuccessResponse<T>`: contrato de respuesta con envelope
- `ApiErrorResponse`: contrato de respuesta de error
- `SuccessResponsePolicy`: define el modo de respuesta (envelope o no-content)
- `SuccessResponseStrategy`: interfaz para estrategias de respuesta

### Decoradores

- `@SuccessMessage('mensaje')`: aplica política envelope con mensaje personalizado
- `@NoContentSuccess()`: aplica política no-content (204)

### Interceptor global con patrón Strategy

`HttpResponseInterceptor` usa el patrón Strategy para manejar diferentes modos de respuesta:

1. Lee la política desde metadata del endpoint
2. Selecciona la estrategia correspondiente
3. Delega el procesamiento a la estrategia

**Estrategias disponibles:**

- `EnvelopeSuccessStrategy`: construye ApiSuccessResponse con data, message, timestamp, etc.
- `NoContentSuccessStrategy`: valida y retorna respuesta vacía para 204

### Exception filter global

`HttpExceptionFilter` normaliza errores y agrega metadata común.

## Reglas

1. Los controllers siguen devolviendo DTOs de transporte (o void para no-content).
2. El wrapper uniforme se aplica en infraestructura global según la política.
3. La paginación interna se expone como `data + meta` en modo envelope.
4. Los mensajes de éxito deben definirse con `@SuccessMessage` para modo envelope.
5. Los endpoints con `@NoContentSuccess()` deben devolver `Promise<void>`.
6. Los errores de validación, negocio e inesperados se normalizan al mismo envelope.

## Paginación

### Contrato interno

La aplicación puede devolver `PaginatedResult<T>` con `items` y `pagination`.

### Contrato HTTP

El borde lo transforma a (solo en modo envelope):

- `data`
- `meta.total`
- `meta.page`
- `meta.limit`
- `meta.totalPages`

## Uso en controllers

### Ejemplo: Endpoint con representación (envelope)

```ts
import { SuccessMessage } from '../../../shared/http';

@Post()
@HttpCode(HttpStatus.CREATED)
@SuccessMessage('Event created successfully')
async create(
    @Body() dto: CreateEventRequestDto,
    @CurrentUser() user: AuthenticatedUser,
): Promise<void> {
    await this.commandBus.execute(
        new CreateEventCommand({ ...dto, userId: user.userId }),
    );
}
```

### Ejemplo: Comando sin representación (no-content)

```ts
import { NoContentSuccess } from '../../../shared/http';

@Patch(':id')
@NoContentSuccess()
async update(
    @Param('id') id: string,
    @Body() dto: UpdateEventRequestDto,
    @CurrentUser() user: AuthenticatedUser,
): Promise<void> {
    await this.commandBus.execute(
        new UpdateEventCommand({ id, ...dto, userId: user.userId }),
    );
}
```

## Beneficios

- consistencia total para frontend
- menor boilerplate en controllers
- mejor observabilidad con `timestamp` y `path`
- separación limpia entre aplicación y transporte
- soporte explícito para comandos sin representación
- validaciones automáticas de configuración (modo vs status code)

## Referencias

- [Ejemplos de respuestas HTTP](./http-response-examples.md)
- [Auth Module](../04-modules/auth-module.md)
- [Events Module](../04-modules/events-module.md)
