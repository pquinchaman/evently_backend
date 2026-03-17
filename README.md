# Evently Backend

Backend para la plataforma de invitaciones a eventos Evently - MVP enfocado en bodas con escalabilidad para múltiples tipos de eventos.

Scalable Event Management & Digital Invitation API built with NestJS, TypeScript, and MySQL. Features dynamic RSVP, guest management, and multi-event support.

## 🚀 Inicio Rápido

```bash
# Opción 1: Script automatizado
./setup.sh

# Opción 2: Manual
npm install
# Crear base de datos: mysql -u root -p -e "CREATE DATABASE evently;"
npm run migration:run
npm run seed:run
npm run start:dev
```

El servidor estará disponible en: **http://localhost:3000/api**

## 📚 Stack Tecnológico

- **Node.js** - Runtime
- **NestJS** - Framework backend
- **TypeScript** - Lenguaje
- **MySQL** - Base de datos
- **TypeORM** - ORM
- **JWT** - Autenticación
- **bcrypt** - Encriptación de contraseñas
- **Passport** - Estrategias de autenticación

## 📁 Estructura del Proyecto

```
src/
├── domain/        # Modelo de negocio compartido (carpeta técnica, no módulo Nest)
│   ├── entities/    # ⭐ Entidades del dominio
│   └── enums/     # Enumeraciones (event-type, rsvp-status)
└── database/      # Infraestructura de persistencia (carpeta técnica, no módulo Nest)
    ├── migrations/  # Migraciones TypeORM
    └── seeders/     # Sistema de seeders (basado en template-backend)
        ├── config/    # Configuración de seeders
        └── entities/  # Seeders por entidad
```

> **Nota:** Los módulos funcionales (auth, users, events, guests, rsvp, public) se implementarán en futuras versiones.

Para más detalles, ver [STRUCTURE.md](./STRUCTURE.md)

## 🔑 Configuración

### Variables de Entorno

El archivo `.env` ya está configurado con valores por defecto. Edítalo según tus necesidades:

```env
NODE_ENV=local
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=password
DB_DATABASE=evently
JWT_SECRET=your-secret-key-change-in-production
```

### Base de Datos

1. Asegúrate de tener MySQL corriendo
2. Crea la base de datos:
   ```bash
   mysql -u root -p -e "CREATE DATABASE evently;"
   ```
3. Ejecuta las migraciones:
   ```bash
   npm run migration:run
   ```
4. Carga datos iniciales (opcional):
   ```bash
   npm run seed:run
   ```

## 📌 Endpoints Principales

> **Estado:** La aplicación base está configurada. Los endpoints se implementarán en futuras versiones según el MVP.

### Planeados para implementación:

**Autenticación**
```
POST   /api/auth/register    - Registrar usuario nuevo
POST   /api/auth/login       - Iniciar sesión
GET    /api/auth/me          - Perfil de usuario (requiere JWT)
```

**Eventos (requiere autenticación)**
```
POST   /api/events                - Crear evento
GET    /api/events/:id            - Obtener evento
PATCH  /api/events/:id            - Actualizar evento
DELETE /api/events/:id            - Eliminar evento
GET    /api/events/:id/dashboard  - Estadísticas del evento
```

**Invitados (requiere autenticación)**
```
POST   /api/events/:eventId/guests  - Crear invitado
GET    /api/events/:eventId/guests  - Listar invitados de un evento
PATCH  /api/guests/:id              - Actualizar invitado
DELETE /api/guests/:id              - Eliminar invitado
```

**Público (sin autenticación)**
```
GET    /api/public/events/:slug  - Ver página pública del evento
POST   /api/public/rsvp          - Confirmar asistencia (RSVP)
```

## 🗄️ Sistema de Seeders

El sistema de seeders está basado en `template-backend/src/database` e incluye:

- **Clase base abstracta** para reutilización
- **Executor** que ejecuta seeders en orden
- **Registry** para registrar nuevos seeders fácilmente
- **Seeders por entidad** (User, Event)

### Comandos:
```bash
npm run seed:run      # Ambiente local
npm run seed:run:dev  # Ambiente development
```

Para agregar nuevos seeders, edita `src/database/seeders/config/seeder-registry.ts`

## 🛠️ Comandos Disponibles

```bash
# Desarrollo
npm run start:dev      # Modo desarrollo con hot-reload
npm run start:debug    # Modo debug

# Producción
npm run build          # Compilar TypeScript
npm run start:prod     # Ejecutar versión compilada

# Base de datos
npm run migration:generate --name=MigracionName  # Generar migración
npm run migration:run                            # Ejecutar migraciones
npm run migration:revert                         # Revertir última migración

# Seeders
npm run seed:run       # Ejecutar seeders (local)
npm run seed:run:dev   # Ejecutar seeders (development)

# Testing
npm run test           # Unit tests
npm run test:e2e       # End-to-end tests
npm run test:cov       # Coverage

# Linting
npm run lint           # Ejecutar E

✅ Configuración base de NestJS con TypeScript
✅ Configuración de MySQL con TypeORM
✅ Módulo de dominio con entidades definidas
✅ Sistema de migraciones TypeORM
✅ Sistema de seeders con datos iniciales
✅ Variables de entorno configurables
✅ Validaciones automáticas (ValidationPipe)
✅ CORS configurado
✅ Prefijo global de API (`/api`)

## 🔮 Roadmap (Próximas Implementaciones)

### MVP - Fase 1
- [ ] Módulo de autenticación (JWT + Passport)
- [ ] Módulo de usuarios
- [ ] Módulo de eventos (CRUD + dashboard)
- [ ] Módulo de invitados con códigos únicos
- [ ] Sistema RSVP público
- [ ] Endpoints públicos sin autenticación

### Post-MVP✅ CORS configurado
✅ Variables de entorno configurables

## 🔮 Roadmap (Post-MVP)

- [ ] Galería de fotos
- [ ] Línea de tiempo del evento
- [ ] Lista de reproducción de música
- [ ] Registro de regalos
- [ ] Notificaciones por email
- [ ] Invitaciones por WhatsApp
- [ ] Gestión de asientos
- [ ] Plantillas multi-evento
- [ ] Upload de imágenes a S3
- [ ] Paginación en endpoints
- [ ] Filtros avanzados
- [ ] Importación CSV de invitados

## 📖 Documentación

- **[STRUCTURE.md](./STRUCTURE.md)** - Estructura detallada del proyecto
> **Nota:** Los seeders están configurados pero los módulos funcionales aún no están implementados. Ejecuta los seeders cuando implementes los módulos de autenticación y eventos.

Después de ejecutar los seeders:
```
Email: admin@evently.com
Password: password123

Evento de ejemplo: jose-y-maria (slug)
Email: admin@evently.com
Password: password123

Evento de ejemplo: jose-y-maria (slug)
URL pública: http://localhost:3000/api/public/events/jose-y-maria
```

## 🤝 Contribución

Este proyecto sigue la arquitectura modular de NestJS. Cada módulo es independiente y reutilizable.

## 📄 Licencia

UNLICENSED - Proyecto privado
