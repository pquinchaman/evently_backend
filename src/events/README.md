# Events Module

Este módulo gestiona las operaciones relacionadas con eventos en la aplicación Evently.

## Estructura

```
events/
├── commands/
│   └── create-event/
│       ├── create-event.command.ts    # Command y payload
│       ├── create-event.handler.ts    # Handler (extiende CreateEntityHandler)
│       └── index.ts
├── http/
│   ├── controllers/
│   │   ├── create-event.controller.ts
│   │   └── index.ts
│   ├── requests/
│   │   ├── create-event.request.dto.ts
│   │   └── index.ts
│   ├── responses/
│   │   ├── create-event.response.dto.ts
│   │   └── index.ts
│   ├── decorators/
│   └── guards/
├── services/
├── events.module.ts
└── index.ts
```

## Características Implementadas

### ✅ Crear Evento

**Endpoint:** `POST /events`  
**Autenticación:** Requerida (JWT)

Crea un nuevo evento asociado al usuario autenticado.

**Request:**
```json
{
  "title": "Boda de Juan y María",
  "eventType": "wedding",
  "eventDate": "2026-06-15",
  "locationName": "Jardín Las Rosas",
  "locationAddress": "Av. Principal 123, Ciudad",
  "description": "Celebración de nuestra boda",
  "rsvpEnabled": true
}
```

**Response:**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "title": "Boda de Juan y María",
  "slug": "boda-de-juan-y-maria",
  "eventType": "wedding",
  "eventDate": "2026-06-15T00:00:00.000Z",
  "locationName": "Jardín Las Rosas",
  "locationAddress": "Av. Principal 123, Ciudad",
  "description": "Celebración de nuestra boda",
  "rsvpEnabled": true,
  "ownerId": "123e4567-e89b-12d3-a456-426614174000",
  "createdById": "123e4567-e89b-12d3-a456-426614174000",
  "createdAt": "2026-03-17T10:30:00.000Z"
}
```

## Convenciones Aplicadas

### CQRS
- ✅ Command con payload inmutable
- ✅ Handler extiende `CreateEntityHandler`
- ✅ Implementa `resolveCreationContext` para generar slug único
- ✅ Implementa `mapToEntityData` para mapear payload + contexto a entidad

### DTOs
- ✅ Separación de Request y Response DTOs
- ✅ Request DTO con validaciones usando class-validator
- ✅ Response DTO específico del endpoint
- ✅ No se reutilizan DTOs entre casos de uso

### Módulo
- ✅ Declaración local de `EventEntity` con `TypeOrmModule.forFeature()`
- ✅ No depende de módulos globales de dominio
- ✅ Importa `CqrsModule` de NestJS

## Validaciones de Negocio

1. **Slug generado automáticamente:** El sistema genera un slug único basado en el título del evento
2. **Slug único:** El handler valida que no exista otro evento con el mismo slug
3. **Usuario autenticado:** El endpoint requiere autenticación JWT
4. **Campos requeridos:** title, eventType, eventDate son obligatorios
5. **RSVP por defecto:** Si no se especifica, `rsvpEnabled` es `true`

## Tipos de Evento

Los tipos de evento disponibles son:
- `wedding` - Boda (por defecto)
- `birthday` - Cumpleaños
- `corporate` - Corporativo
- `graduation` - Graduación
- `baby_shower` - Baby Shower
- `anniversary` - Aniversario

## Próximas Implementaciones

- [ ] Listar eventos del usuario
- [ ] Obtener detalle de un evento
- [ ] Actualizar evento
- [ ] Eliminar evento
- [ ] Buscar eventos por filtros
