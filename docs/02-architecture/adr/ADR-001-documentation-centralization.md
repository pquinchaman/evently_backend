# ADR-001: Centralización de la documentación operativa

## Estado

Aprobado

## Contexto

La documentación del proyecto estaba distribuida entre la raíz del workspace, la raíz del backend y varias carpetas dentro de `src/`.

Esto generaba tres problemas principales:

1. Duplicación de contenido entre README, estructura, módulos y documentos de dominio.
2. Contradicciones de estado entre documentos que describen el mismo tema.
3. Historial de Git ruidoso, porque cambios pequeños obligaban a tocar múltiples archivos.

## Decisión

La documentación operativa y técnica vigente del backend se centraliza en la carpeta `docs/` ubicada en la raíz del repositorio `evently_backend`.

Se aplican las siguientes reglas:

1. `docs/README.md` es el punto de entrada principal para documentación operativa.
2. Los README de carpetas funcionales pueden mantenerse de forma transitoria, pero dejan de ser el índice principal del proyecto.
3. Los documentos estratégicos o de planeación permanecen fuera de `docs/` y se enlazan desde el índice.
4. Cada tema debe tener una única fuente canónica.

## Consecuencias

### Beneficios

- Navegación más clara para el equipo.
- Menos duplicación de contenido.
- Mejor trazabilidad de cambios en Git.
- Menor riesgo de que dos documentos describan estados distintos del sistema.

### Costos

- La migración inicial requiere mover, fusionar o reducir varios archivos existentes.
- Durante la transición coexistirán enlaces a documentos antiguos y nuevos.

## Alcance explícitamente fuera de esta ADR

- No redefine la estructura del producto ni del dominio.
- No reemplaza documentos de planeación como especificaciones o planes de refactorización.
- No obliga a completar toda la migración en un solo cambio.

## Referencias

- [Índice de documentación](../../README.md)
- [README del backend](../../../README.md)
- [Estructura del proyecto](../project-structure.md)
- [Arquitectura de módulos](../module-architecture.md)
- [Guest Management Domain](../../03-domain/guest-management-domain.md)
- [Especificación MVP](../../../../event-invitation-mvp-spec.md)
