# MVP de Gestión de Invitados

**Fecha de implementación:** 13 de mayo de 2026  
**Alcance:** Funcionalidad mínima para que organizadores gestionen grupos de invitación de forma privada

---

## ✅ Funcionalidad Implementada

### Backend

#### Endpoints Disponibles

1. **POST /api/events/:eventId/invitation-groups**
   - Crea un nuevo grupo de invitación
   - Genera automáticamente código único de 8 caracteres
   - Crea transaccionalmente: InvitationGroup + Guest principal + Rsvp inicial (pending)
   - Validación: Solo el owner del evento puede crear grupos
   - Request body:
     ```typescript
     {
       invitationLabel?: string
       openCompanionCapacity?: number
       primaryGuest: {
         fullName: string
         ageGroup?: 'adult' | 'child'
         email?: string
         phone?: string
       }
     }
     ```
   - Response: InvitationGroupResponseDto completo con relaciones

2. **GET /api/events/:eventId/invitation-groups**
   - Lista todos los grupos de invitación de un evento
   - Validación: Solo el owner del evento puede ver la lista
   - Filtra grupos archivados (archivedAt IS NULL)
   - Ordena por fecha de creación descendente
   - Response: Array de InvitationGroupListItemResponseDto con:
     - Información del grupo (código, etiqueta, contacto)
     - Nombre del guest principal
     - Estado actual del RSVP
     - Conteo de invitados nominales

#### Arquitectura

- **Patrón:** CQRS (Command para crear, Query para listar)
- **Handlers:**
  - `CreateInvitationGroupHandler`: Comando de creación
  - `FindInvitationGroupsHandler`: Query de listado
- **Controllers:**
  - `CreateInvitationGroupController`: POST endpoint
  - `FindInvitationGroupsController`: GET endpoint
- **Servicios:**
  - `InvitationCodeService`: Generación de códigos únicos
- **Documentación:** Módulo documentado en `/evently_backend/docs/04-modules/invitations-module.md`

---

### Frontend

#### Páginas Implementadas

1. **EventGuests** (`/events/:id/guests`)
   - Lista todos los grupos de invitación del evento
   - Tabla con columnas:
     - Grupo (etiqueta, email de contacto)
     - Invitado Principal (nombre)
     - Código (formato código)
     - Invitados (count + open companions)
     - Estado RSVP (badge con color)
   - Estado vacío con CTA para crear primer grupo
   - Loading states y error handling
   - Breadcrumbs de navegación
   - Botón "Agregar Grupo" en header

2. **AddGuest** (`/events/:id/guests/add`)
   - Formulario para crear nuevo grupo de invitación
   - Secciones:
     - **Información del Grupo:**
       - Etiqueta del grupo (opcional)
       - Cupos para acompañantes abiertos (número, default 0)
     - **Invitado Principal:**
       - Nombre completo (requerido)
       - Grupo de edad (adulto/niño)
       - Email (opcional)
       - Teléfono (opcional)
   - Validación con react-hook-form
   - Feedback de éxito mostrando código generado
   - Auto-redirección a lista después de 3 segundos
   - Breadcrumbs y botón cancelar

#### Integración

- **Servicio API:** `invitationGroupService.ts`
  - `getByEvent(eventId)`: Obtiene lista de grupos
  - `create(eventId, payload)`: Crea nuevo grupo
- **Tipos:** Interfaces TypeScript en `/src/types/index.ts`
  - `InvitationGroup`: Tipo de grupo en frontend
  - `CreateInvitationGroupPayload`: Payload de creación
- **Rutas:** Montadas en `App.tsx` con PrivateLayout
- **Navegación:** Links desde EventDetailActions cuando evento publicado y rsvpEnabled

---

## 🔒 Restricciones del MVP

### Acceso y Visibilidad

- **Solo organizador:** Únicamente el owner del evento puede ver y crear grupos
- **Sin página pública:** Los invitados NO pueden ver su invitación aún
- **Sin RSVP público:** Los invitados NO pueden confirmar/declinar asistencia aún
- **Sin compartir:** No hay funcionalidad para enviar links o copiar código

### Operaciones Limitadas

- **Solo listar y crear:** No hay edición, eliminación o detalle de grupos
- **Sin gestión de guests:** No se pueden agregar/eliminar guests después de crear el grupo
- **Sin actualización de RSVP:** Estado RSVP se muestra pero no se puede cambiar desde UI
- **Sin métricas:** No hay contadores ni estadísticas de asistencia

### UI Simplificada

- **Sin búsqueda/filtros:** Lista todos los grupos sin capacidad de filtrar
- **Sin paginación:** Carga todos los grupos en una sola página
- **Sin ordenamiento dinámico:** Solo orden por fecha de creación
- **Sin acciones por fila:** No hay menús contextuales ni acciones inline

---

## 📋 Funcionalidades Pendientes (Backlog)

### Prioridad Alta

1. **Página pública de invitación**
   - Vista pública accesible por código único
   - Información del evento (título, fecha, lugar)
   - Detalle de invitados del grupo
   - Formulario para RSVP (confirmar/declinar)

2. **RSVP público**
   - Endpoint público para actualizar RSVP por código
   - Validación de código sin autenticación
   - Actualización de estado + captura de data de contacto
   - Email de confirmación (opcional)

3. **Compartir invitación**
   - Botón "Copiar Link" en lista de grupos
   - Generación de URL pública: `/invitations/:code`
   - Toast de confirmación al copiar

### Prioridad Media

4. **CRUD completo de grupos**
   - Editar grupo (label, contacto, capacidad)
   - Eliminar grupo (soft delete con archivedAt)
   - Vista de detalle de grupo individual

5. **Gestión de guests**
   - Agregar guests adicionales al grupo
   - Editar información de guest
   - Eliminar guest del grupo

6. **Métricas de asistencia**
   - Contador de confirmados/declinados/pendientes
   - Gráfico de distribución de RSVP
   - Total de asistentes esperados

### Prioridad Baja

7. **Búsqueda y filtros**
   - Buscar por nombre, email, código
   - Filtrar por estado RSVP
   - Filtrar por tipo de invitado (adulto/niño)

8. **Paginación**
   - Paginación server-side para eventos con muchos grupos
   - Configuración de items por página

9. **Notificaciones**
   - Email automático al crear grupo con link de invitación
   - Recordatorios previos al evento
   - Notificación al organizador cuando alguien confirma

10. **EventContext**
    - Context de React para compartir estado del evento
    - Evitar re-fetch en navegación entre páginas del evento
    - Cache local con react-query

---

## 🎯 Criterios de Aceptación MVP

### Backend

- ✅ Endpoint POST crea grupo + guest + rsvp en una transacción
- ✅ Endpoint GET lista grupos con información completa
- ✅ Validación de ownership en ambos endpoints
- ✅ Código de invitación único de 8 caracteres generado automáticamente
- ✅ Response DTOs con transformaciones para campos computados
- ✅ Módulo registrado con handlers y controllers
- ✅ Sin errores de TypeScript

### Frontend

- ✅ Página de lista muestra todos los grupos del evento
- ✅ Tabla con información relevante (código, nombre, RSVP, count)
- ✅ Estado vacío con CTA claro
- ✅ Formulario de creación completo y funcional
- ✅ Validación de campos requeridos
- ✅ Feedback visual al crear exitosamente
- ✅ Navegación fluida con breadcrumbs
- ✅ Loading states y error handling
- ✅ Integración con API funcionando
- ✅ Sin errores de TypeScript

### Documentación

- ✅ Módulo guests documentado en estructura canónica
- ✅ Este archivo MVP documenta alcance y limitaciones
- ✅ Status actualizado en implementation-status.md

---

## 🚀 Próximos Pasos

Para convertir este MVP en funcionalidad completa:

1. **Fase 2: RSVP Público** (1-2 días)
   - Crear endpoint público de RSVP
   - Crear página pública de invitación
   - Implementar flujo de confirmación

2. **Fase 3: Compartir y Notificar** (1 día)
   - Botón copiar link en UI
   - Email al crear invitación (opcional)
   - Toast de confirmación

3. **Fase 4: CRUD Completo** (2-3 días)
   - Endpoints UPDATE y DELETE
   - Páginas de edición y detalle
   - Gestión completa de guests

4. **Fase 5: Métricas y UX** (2-3 días)
   - Dashboard de asistencia
   - Búsqueda y filtros
   - Paginación
   - EventContext para optimización

---

## 📊 Estado Actual

**Última actualización:** 13 de mayo de 2026

| Componente | Estado | Notas |
|------------|--------|-------|
| Backend POST | ✅ Completo | Creación transaccional funcionando |
| Backend GET | ✅ Completo | Listado con relaciones y filtros |
| Frontend Lista | ✅ Completo | Tabla con todos los campos |
| Frontend Formulario | ✅ Completo | Validación y feedback |
| Rutas | ✅ Montadas | Integradas en App.tsx |
| Documentación | ✅ Completa | Módulo y MVP documentados |
| Tests | ❌ Pendiente | No incluidos en MVP |
| Página Pública | ❌ Pendiente | Fase 2 |
| RSVP Público | ❌ Pendiente | Fase 2 |
| Compartir | ❌ Pendiente | Fase 3 |

---

**MVP COMPLETADO** - Listo para uso interno por organizadores. Siguiente fase: RSVP Público.
