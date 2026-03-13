# Estructura del Proyecto Evently Backend

## 📁 Estructura de Directorios Actual

```
evently_backend/
├── src/
│   ├── domain/                        # Módulo de dominio
│   │   ├── entities/                    # ⭐ Entidades del dominio
│   │   │   ├── user.entity.ts
│   │   │   ├── event.entity.ts
│   │   │   ├── guest.entity.ts
│   │   │   └── rsvp.entity.ts
│   │   ├── enums/
│   │   │   ├── event-type.enum.ts     # wedding, birthday, etc.
│   │   │   └── rsvp-status.enum.ts    # pending, confirmed, declined
│   │   └── domain.module.ts
│   │
│   ├── database/                      # ⭐ Módulo de base de datos
│   │   ├── migrations/
│   │   │   └── 1710000000000-InitialMigration.ts
│   │   ├── seeders/
│   │   │   ├── config/
│   │   │   │   ├── seeder.ts          # Clase base de seeders
│   │   │   │   ├── seeder-executor.ts # Ejecutor de seeders
│   │   │   │   └── seeder-registry.ts # Registro de seeders
│   │   │   ├── entities/
│   │   │   │   ├── user.seeder.ts     # Datos iniciales usuarios
│   │   │   │   └── event.seeder.ts    # Datos iniciales eventos
│   │   │   └── run.seeder.ts          # Script principal
│   │   └── database.module.ts
│   │
│   ├── app.module.ts                  # Módulo raíz
│   └── main.ts                        # Punto de entrada
│
├── test/                              # Tests e2e
│   ├── app.e2e-spec.ts
│   └── jest-e2e.json
│
├── typeorm.config.ts                  # Configuración TypeORM
├── package.json
├── tsconfig.json
├── nest-cli.json
├── .env                               # Variables de entorno
├── .env.example
├── .gitignore
├── .prettierrc
├── .eslintrc.js
├── setup.sh                           # Script de configuración
└── README.md

```

> **Nota:** Los módulos funcionales (auth, users, events, guests, rsvp, public) se implementarán progresivamente según las necesidades del proyecto.

## 📊 Entidades del Dominio (entities/)

### UserEntity
- id (UUID)
- name
- email (unique)
- passwordHash
- events (relación 1:N con Event)

### EventEntity
- id (UUID)
- userId (FK)
- title
- slug (unique)
- eventType (enum: wedding, birthday, etc.)
- eventDate
- locationName, locationAddress
- description
- coverImage
- rsvpEnabled
- guests (relación 1:N con Guest)

### GuestEntity
- id (UUID)
- eventId (FK)
- name
- email, phone
- invitationCode (unique, ej: INV-4F7D2A)
- maxCompanions
- rsvp (relación 1:1 con Rsvp)

### RsvpEntity
- id (UUID)
- guestId (FK, unique)
- eventId (FK)
- status (enum: pending, confirmed, declined)
- companions
- message
- confirmedAt

## 🔌 Endpoints Planeados

> **Estado:** La estructura está preparada. Los endpoints se implementarán progresivamente.

### Autenticación (futura implementación)
```
POST   /api/auth/register    - Registrar usuario
POST   /api/auth/login       - Login
GET    /api/auth/me          - Perfil usuario (JWT)
```

### Eventos (futura implementación)
```
POST   /api/events           - Crear evento
GET    /api/events/:id       - Obtener evento
PATCH  /api/events/:id       - Actualizar evento
DELETE /api/events/:id       - Eliminar evento
GET    /api/events/:id/dashboard - Estadísticas del evento
```

### Invitados (futura implementación)
```
POST   /api/events/:eventId/guests  - Crear invitado
GET    /api/events/:eventId/guests  - Listar invitados
PATCH  /api/guests/:id              - Actualizar invitado
DELETE /api/guests/:id              - Eliminar invitado
```

### Público (futura implementación)
```
GET    /api/public/events/:slug  - Ver página pública del evento
POST   /api/public/rsvp          - Confirmar asistencia
```

## 🗄️ Sistema de Seeders

Basado en la referencia de `template-backend/src/database`, el sistema incluye:

- **Seeder base abstracta** (`seeder.ts`): Clase base con lógica reutilizable
- **SeederExecutor** (`seeder-executor.ts`): Ejecuta todos los seeders registrados
- **SeederRegistry** (`seeder-registry.ts`): Registro centralizado de seeders
- **Seeders de entidades**: UserSeeder, EventSeeder (fácil extensión)

### Comandos de seeders:
```bash
npm run seed:run      # Ambiente local
npm run seed:run:dev  # Ambiente desarrollo
```

## 🚀 Comandos Disponibles

```bash
# Instalación
npm install

# Desarrollo
npm run start:dev

# Producción
npm run build
npm run start:prod

# Migraciones
npm run migration:generate --name=NombreMigracion
npm run migration:run
npm run migration:revert

# Seeders
npm run seed:run

# Tests
npm run test
npm run test:e2e
```

## 📝 Variables de Entorno

Ver archivo `.env`:
- `NODE_ENV`: local | development | staging | production
- `PORT`: Puerto del servidor (default: 3000)
- `DB_*`: Configuración MySQL
- `JWT_SECRET`: Secreto para tokens

✅ Configuración base de NestJS con TypeScript
✅ Configuración de MySQL con TypeORM  
✅ Módulo de dominio con 4 entidades (User, Event, Guest, RSVP)
✅ Enumeraciones (EventType, RsvpStatus)
✅ Sistema de migraciones TypeORM
✅ Sistema de seeders basado en template-backend
✅ Validaciones con class-validator
✅ CORS habilitado
✅ Prefijo global `/api`
✅ Variables de entorno configurables

## 🔮 Características Futuras (MVP - Fase 1)

- [ ] Módulo de autenticación (JWT + Passport)
- [ ] Módulo de usuarios
- [ ] Módulo de eventos (CRUD + dashboard)
- [ ] Módulo de invitados con códigos únicos
- [ ] Sistema RSVP público
- [ ] Dashboard de estadísticas
- [ ] Endpoints públicos sin autenticación

## 🔮 Características Futuras (Post-MVP)

- [ ] Galería de fotos
- [ ] Línea de tiempo del evento
- [ ] Lista de reproducción de música
- [ ] Registro de regalos
- [ ] Notificaciones por email
- [ ] Invitaciones por WhatsApp
- [ ] Gestión de asientos
- [ ] Plantillas multi-evento
- [ ] Gestión de asientos
- Plantillas multi-evento
- Upload de imágenes a S3

## 📋 Instalación Rápida

```bash
# 1. Navegar al directorio
cd evently_backend

# 2. Instalar dependencias
npm install

# 3. Crear base de datos MySQL
mysql -u root -p -e "CREATE DATABASE evently;"

# 4. Ejecutar migraciones
npm run migration:run

# 5. Ejecutar seeders
npm run seed:run

# 6. Iniciar servidor
npm run start:dev
```

O usar el script automatizado:
```bash
./setup.sh
```

## 🔗 Referencias

- Especificación MVP: `../event-invitation-mvp-spec.md`
- Template de referencia: `../template-backend/`
