# Local Setup

Este documento concentra los pasos mínimos para levantar el backend localmente.

## Requisitos

- Node.js
- MySQL
- npm

## Opción rápida

```bash
./setup.sh
```

## Opción manual

```bash
npm install
npm run migration:run
npm run seed:run
npm run start:dev
```

## Variables de entorno base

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

## Base URL local

- `http://localhost:3000/api`

## Referencias

- [README del backend](../../README.md)
- [Base de datos y seeders](./database-and-seeders.md)
