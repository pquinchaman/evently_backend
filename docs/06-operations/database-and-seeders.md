# Base de Datos y Seeders

Este documento concentra la operación local relacionada con migraciones y seeders.

## Base de datos local

Antes de correr migraciones, asegúrate de tener creada la base de datos:

```bash
mysql -u root -p -e "CREATE DATABASE evently;"
```

## Migraciones

```bash
npm run migration:run
npm run migration:revert
```

## Seeders

```bash
npm run seed:run
npm run seed:run:dev
```

## Alcance actual de seeders

El sistema de seeders provee datos iniciales para desarrollo y se apoya en una infraestructura ubicada en `src/database/seeders`.

## Usuarios de desarrollo

En ambientes `local` y `development`, el seeder de usuarios crea estas cuentas iniciales:

- Administrador: `admin@evently.com` / `8t=RCVL)`
- Organizador: `patricio.quinchaman@evently.com` / `organizador123`

Estas credenciales son solo para desarrollo local y deben cambiarse si se reutilizan fuera de ese contexto.

## Cuándo actualizar este documento

1. Si cambia el flujo de creación de base de datos local.
2. Si se agregan o eliminan comandos de migración.
3. Si cambia el alcance o convención del sistema de seeders.
4. Si cambian las credenciales o tipos de usuarios provistos para desarrollo.

## Referencias

- [Local setup](./local-setup.md)
- [Estado de implementación](../07-status/implementation-status.md)
