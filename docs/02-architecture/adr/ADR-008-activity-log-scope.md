# ADR-008 — Scope del activity log: evento vs. gobernanza de acceso

**Estado:** Aceptado  
**Fecha:** 2026-05-29  
**Autores:** Equipo Evently

---

## Contexto

Al implementar Fase 1 (colaboración B2C), se registraron en `event_activity` los
siguientes tipos de acción:

- `COLLABORATOR_INVITED`
- `COLLABORATOR_ACCEPTED`
- `COLLABORATOR_REMOVED`
- `OWNERSHIP_TRANSFERRED`
- `EVENT_CLAIMED`

La pregunta surgió al evaluar si estos eventos tienen valor en el timeline de actividad
del evento que ve el organizador.

---

## Decisión

**Los eventos de colaboración y ownership NO se registran en `event_activity`.**

Son eventos de gobernanza de acceso — responden "¿quién puede gestionar este evento?",
no "¿qué le pasó a este evento?". Son conceptos distintos con audiencias distintas.

---

## Razonamiento

### Dos preguntas, dos audiencias

| Timeline (`event_activity`) | Gobernanza de acceso |
|-----------------------------|----------------------|
| "¿Qué pasó en mi evento?" | "¿Quién controla mi evento?" |
| Organizador + co-organizadores | Solo el owner |
| RSVPs, cambios de fecha, alta de invitados | Invitaciones de acceso, transfers, claims |
| Valor de negocio continuo | Registro puntual de cambio de control |

### Precedentes en la industria

- **Luma / Partiful**: el timeline del evento muestra actividad de asistentes y cambios
  del evento. El manejo de co-hosts es una función de admin separada, no aparece en el feed.
- **Eventbrite**: roles y permisos viven en un panel de equipo separado del historial del evento.
- **Notion / Linear**: distinguen explícitamente "Activity History" (cambios en el contenido)
  de "Audit Log" (cambios de acceso). El Audit Log es solo visible para admins.
- **GitHub**: "Activity View" (commits, PRs) es diferente del "Organization Audit Log"
  (cambios de membresía y permisos).

### Por qué la mezcla es problemática en B2C

En B2C, el organizador usa el timeline para entender la actividad de su evento —
quién confirmó asistencia, qué cambió, cuándo. Ver "Invitaste a Juan como co-organizador"
mezclado con "15 confirmaciones recibidas" es ruido que degrada la señal del feed.

Adicionalmente, los valores del enum `COLLABORATOR_INVITED`, etc. **nunca estuvieron
en el check constraint del `action` column en la DB** — la inserción habría fallado
en runtime. El logging de gobernanza era dead code desde el día uno.

---

## Consecuencias

**Positivas:**
- El timeline de actividad mantiene una semántica clara y enfocada
- Menos ruido para el organizador en la vista principal
- Los handlers de colaboración y ownership son más simples (sin lógica de activity log)

**Negativas / trade-offs:**
- No hay registro de quién fue colaborador, cuándo, o cuándo se transfirió la propiedad
- En caso de disputa o auditoría, esta información no está disponible en esta fase

---

## Cuándo introducir un registro de gobernanza

El registro de acceso se vuelve necesario cuando:

1. **B2B con múltiples administradores por workspace**: un admin de la organización
   necesita ver quién otorgó acceso a quién, con timestamps.
2. **Disputas de ownership**: si un evento fue reclamado o transferido sin autorización,
   hay que poder auditar quién tomó la acción y cuándo.
3. **Compliance**: sectores regulados (salud, finanzas) pueden requerir logs de acceso
   por razones legales.

### Diseño futuro: `workspace_audit_log`

Cuando ese momento llegue, la entidad correcta es un **audit log a nivel de workspace**,
no un log por evento individual:

```
workspace_audit_log
├── id
├── workspace_id      ← scope de la organización
├── actor_user_id     ← quién realizó la acción
├── actor_label       ← nombre en el momento de la acción
├── action            ← ACCESS_GRANTED, ACCESS_REVOKED, OWNERSHIP_TRANSFERRED, EVENT_CLAIMED, ...
├── target_type       ← 'event' | 'workspace' | 'member'
├── target_id         ← id del recurso afectado
├── target_label      ← nombre del recurso en el momento de la acción
├── metadata          ← json con datos adicionales (rol, email, etc.)
└── created_at
```

**Por qué workspace-level y no event-level:**
- En B2B, el owner de la organización necesita visibilidad transversal sobre todos sus eventos.
- El scope de la auditoría es "¿qué pasó en mi organización?" no "¿qué pasó en este evento?".
- Un log por evento duplicaría la infraestructura sin aportar más valor que un filtro.

**Por qué no extender `event_activity`:**
- `event_activity` responde a "¿qué le pasó al evento?" — tiene semántica de producto, no de seguridad.
- El audit log es infraestructura de gobernanza con visibilidad restringida (solo owners/admins).
- Mezclarlo en la misma tabla acoplaría producto y seguridad.

---

## Relación con otros ADRs

- ADR-006 — separación `event-collaborators` / `event-ownership`: consolida que son
  módulos de gobernanza distintos del ciclo de vida del evento.
- ADR-007 — un comando, un agregado: el cleanup de gobernanza ocurre en listeners,
  no en el handler del evento de negocio.
- ADR-004 — patrón EventBus para side effects: cuando se implemente el audit log,
  seguirá el mismo patrón — domain event → listener → insert en `workspace_audit_log`.
