# ADR-002: Soporte para respuestas 204 No Content con patrón Strategy

## Estado

Aceptado

## Fecha

2026-05-06

## Contexto

El backend tenía una convención HTTP uniforme donde todas las respuestas exitosas se envolvían en `ApiSuccessResponse` con el mismo formato: `success`, `statusCode`, `message`, `data`, `meta`, `timestamp` y `path`.

Esta convención funcionaba bien para endpoints que devuelven recursos o resultados con representación, pero presentaba inconsistencias para comandos que no necesitan devolver payload:

1. **Comandos de actualización**: El endpoint PATCH /events/:id respondía con 200 OK pero devolvía `Promise<void>`, resultando en `data: undefined` o `data: null` en el envelope.

2. **Ambigüedad semántica**: 200 OK con data vacío no expresa claramente que es un comando sin representación.

3. **Flujo de frontend**: En pantallas de edición donde el usuario guarda y navega inmediatamente a otra vista (listado/dashboard), devolver el recurso actualizado no aporta valor, ya que la pantalla destino vuelve a cargar datos.

4. **Falta de soporte formal para 204**: Aunque HTTP 204 No Content es el status correcto para estos casos, el interceptor global estaba diseñado para envolver siempre la respuesta, lo que entraba en conflicto con la semántica de 204 (sin body).

## Decisión

Implementamos soporte explícito para dos políticas de respuesta HTTP exitosa mediante el patrón Strategy:

### 1. Modo Envelope (por defecto)

- Envuelve el resultado en `ApiSuccessResponse`
- Aplica a endpoints que devuelven recursos
- Usa decorador `@SuccessMessage('mensaje')`
- Incluye data, message, timestamp, path, etc.

### 2. Modo No Content

- Responde con 204 No Content sin body
- Aplica a comandos sin representación
- Usa decorador `@NoContentSuccess()`
- Ideal para update, delete, toggle, etc.

### Arquitectura

```
HttpResponseInterceptor (coordinador)
    ↓
Lee SuccessResponsePolicy desde metadata
    ↓
Selecciona estrategia por modo
    ↓
┌─────────────────────┬──────────────────────┐
│ EnvelopeStrategy    │ NoContentStrategy    │
│ - Normaliza result  │ - Valida status 204  │
│ - Construye envelope│ - Valida payload void│
│ - Traduce paginación│ - Retorna undefined  │
└─────────────────────┴──────────────────────┘
```

### Componentes nuevos

- `SuccessResponsePolicy`: interfaz para definir modo de respuesta
- `SuccessResponseStrategy`: interfaz para estrategias
- `EnvelopeSuccessStrategy`: implementa modo envelope
- `NoContentSuccessStrategy`: implementa modo no-content
- `@NoContentSuccess()`: decorador compuesto que aplica 204 + política

### Validaciones

La estrategia no-content valida:
- Que el status sea 204 (falla si no lo es)
- Que el controller no devuelva payload útil (falla si devuelve algo)

Esto previene configuraciones inválidas en desarrollo.

## Consecuencias

### Positivas

1. **Semántica HTTP correcta**: 204 expresa claramente "comando ejecutado sin representación"

2. **Convención explícita**: La política ya no se infiere del status code, se declara mediante decoradores

3. **Extensibilidad**: El patrón Strategy facilita agregar nuevos modos de respuesta en el futuro sin modificar el interceptor

4. **Validaciones automáticas**: Se previenen configuraciones inválidas (ej: no-content con status 200)

5. **Menor payload**: En comandos sin representación, se elimina el overhead del envelope

6. **Consistencia de flujos**: Formaliza el patrón "guardar y navegar" vs "guardar y mostrar recurso actualizado"

7. **Separación de responsabilidades**: El interceptor actúa como coordinador, las estrategias contienen la lógica específica

### Negativas

1. **Más complejidad inicial**: Agregar el patrón Strategy aumenta el número de archivos y abstracciones

2. **Dos contratos de éxito**: El frontend debe manejar dos formas de detectar éxito (envelope vs status 204)

3. **Mensaje de éxito no llega al cliente**: En 204 no hay body, así que mensajes como "Event updated successfully" no viajan al frontend (deben definirse en el cliente)

### Neutrales

1. **Retrocompatibilidad**: Los endpoints existentes con `@SuccessMessage` siguen funcionando igual

2. **Migración opcional**: No es obligatorio migrar todos los comandos a 204, es una decisión por endpoint

## Alternativas consideradas

### 1. 200 OK con data: null

**Rechazada** porque:
- Semántica HTTP débil
- Mantiene el envelope innecesario
- No diferencia claramente comandos con/sin representación

### 2. 204 sin infraestructura especial

**Rechazada** porque:
- El interceptor actual siempre envolvía, generando conflicto
- Quedaría como excepción implícita basada en status code
- Sin validaciones de configuración

### 3. Factory pattern en lugar de Strategy

**Rechazada** porque:
- Agrega complejidad innecesaria para solo dos modos
- Strategy con registro interno (Map) es más simple y directo

## Implementado en

- `src/shared/http/interfaces/success-response-policy.interface.ts`
- `src/shared/http/interfaces/success-response-strategy.interface.ts`
- `src/shared/http/decorators/success-message.decorator.ts` (actualizado)
- `src/shared/http/decorators/no-content-success.decorator.ts` (nuevo)
- `src/shared/http/interceptors/strategies/envelope-success.strategy.ts`
- `src/shared/http/interceptors/strategies/no-content-success.strategy.ts`
- `src/shared/http/interceptors/http-response.interceptor.ts` (refactorizado)
- `src/events/http/controllers/update-event.controller.ts` (migrado a 204)

## Referencias

- [HTTP Response Contract](../../05-api/http-response-contract.md)
- [RFC 7231 - 204 No Content](https://tools.ietf.org/html/rfc7231#section-6.3.5)
- [Pattern: Strategy](https://refactoring.guru/design-patterns/strategy)
