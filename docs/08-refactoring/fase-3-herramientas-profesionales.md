# Fase 3 — Herramientas profesionales

> **Objetivo:** Hacer que el perfil profesional elija Evently sobre Excel + WhatsApp.
> Features orientadas a productividad y presentación al cliente.
>
> **Estimación:** 5–6 días backend (+ 5–6 días frontend)
> **Prerequisito:** Fase 2 completada
> **Estado:** `[ ] No iniciada`

---

## Exportación de datos

- [ ] Instalar dependencias: `npm install @fast-csv/format pdfkit` (o equivalentes)

### Exportación CSV

- [ ] Endpoint: `GET /events/:id/guests/export?format=csv`
  - `assertCan(actorId, eventId, EventAction.MANAGE_GUESTS)`
  - Query params opcionales: `status` (accepted/pending/declined), `groupId`
  - Columnas: nombre completo, email, grupo de invitación, estado RSVP, acompañantes, notas
  - Content-Type: `text/csv`, Content-Disposition: `attachment; filename="invitados-{slug}.csv"`
  - Streaming directo al response — no crear archivo temporal

### Exportación PDF

- [ ] Endpoint: `GET /events/:id/guests/export?format=pdf`
  - Mismos permisos y filtros que CSV
  - Encabezado del PDF: nombre del evento, fecha, lugar, logo del workspace (si `logo_url` existe)
  - Tabla de invitados con las mismas columnas
  - Footer: fecha de generación, total por estado
  - Content-Type: `application/pdf`

---

## Estadísticas del workspace

- [ ] `FindWorkspaceStatsQuery` + handler
  - Agrupado por los últimos 12 meses:
    - Eventos creados por mes
    - Eventos completados (started_at en el pasado y status = archived) por mes
  - Tipo de evento más frecuente (entre todos los eventos del workspace)
  - Tasa promedio de confirmación RSVP (confirmed / total invitados × 100) por evento
  - Lista de organizadores con su conteo de eventos gestionados (solo visible para owner/admin)
- [ ] Endpoint: `GET /workspaces/:id/stats`
  - `assertCan(actorId, workspaceId, WorkspaceAction.VIEW)`
  - Los stats de organizadores requieren `assertCan(..., WorkspaceAction.MANAGE_MEMBERS)`

---

## Branding del workspace

- [ ] Campo `logo_url` ya existe en `workspaces` (incluido en schema de Fase 0)
- [ ] `UpdateWorkspaceBrandingCommand` + handler
  - Payload: `{ workspaceId, logoUrl, actorId }`
  - `assertCan(actorId, workspaceId, WorkspaceAction.UPDATE_SETTINGS)`
  - `logoUrl` debe ser una URL válida (HTTPS)
- [ ] Actualizar `EmailService`: si el workspace tiene `logo_url`, incluirlo en el `<img>` del email
- [ ] Actualizar `EmailService`: incluir el `workspace.name` como remitente visual en todos los emails del workspace
- [ ] Endpoint: `PATCH /workspaces/:id/branding` — body: `{ logoUrl }`

---

## Reporte semanal automático al cliente

- [ ] Instalar dependencia para cron: `@nestjs/schedule` si no está instalado
- [ ] Agregar `ScheduleModule.forRoot()` en `AppModule`
- [ ] Crear `WeeklyReportJob` en `src/workspaces/jobs/weekly-report.job.ts`
  - Se ejecuta cada lunes a las 09:00 (zona horaria a configurar)
  - Para cada evento publicado con portal de cliente activo (`client_portal_token NOT NULL`):
    - Si el evento aún no ocurrió (starts_at > now): enviar reporte
    - Contenido del email: nombre del evento, días restantes, confirmados / pendientes / rechazados
    - Se envía al `contact_email` del evento
- [ ] `ToggleWeeklyReportCommand` + handler
  - Activa/desactiva el reporte semanal a nivel de workspace
  - Agregar columna `weekly_report_enabled BOOLEAN DEFAULT FALSE` en `workspaces`
    (migración adicional o incluir en 0003)
  - `assertCan(actorId, workspaceId, WorkspaceAction.UPDATE_SETTINGS)`
- [ ] Endpoint: `PATCH /workspaces/:id/weekly-report` — body: `{ enabled: boolean }`
- [ ] Crear template de email para reporte semanal en `EmailService`

---

## Verificación de Fase 3

- [ ] La exportación CSV descarga correctamente con todas las columnas esperadas
- [ ] Los filtros de exportación (por estado, por grupo) funcionan correctamente
- [ ] La exportación PDF genera un documento con encabezado del evento
- [ ] Si el workspace tiene logo, el PDF y los emails lo muestran
- [ ] El dashboard del workspace muestra estadísticas históricas de los últimos 12 meses
- [ ] El admin puede ver estadísticas por organizador
- [ ] El reporte semanal se activa y desactiva desde la configuración del workspace
- [ ] Los emails enviados desde un workspace con nombre muestran ese nombre como remitente visual
