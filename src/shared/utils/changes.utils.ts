/**
 * Utilidades para calcular diffs entre snapshots de entidades.
 *
 * Pensado para feature como audit logs, activity timelines o serialización
 * de cambios — cualquier caso donde necesites saber "qué campos cambiaron
 * entre antes y después" de forma estructurada y serializable.
 */

/**
 * Diff de un único campo entre dos snapshots de una entidad.
 *
 * Los valores se almacenan ya normalizados a tipos compatibles con JSON
 * (Date → ISO string, undefined → null) para garantizar serialización estable.
 */
export interface FieldChange {
    from: unknown;
    to: unknown;
}

/**
 * Conjunto de cambios sobre múltiples campos de una entidad.
 *
 * Las claves son los nombres de los campos que efectivamente cambiaron;
 * los campos sin cambios o no trackeados no aparecen en el map.
 *
 * Es la forma persistida en la columna JSON `changes` de `event_activity`.
 */
export type EntityChanges = Record<string, FieldChange>;

/**
 * Compara dos snapshots de una entidad y devuelve sólo los campos que cambiaron.
 *
 * Reglas de comparación:
 * - Sólo se evalúan campos incluidos en `trackableFields`.
 * - Un campo presente en `after` con el mismo valor que en `before` no es un cambio.
 * - Un campo ausente en `after` no es un cambio (no se envió al update).
 * - Las fechas se comparan por su timestamp interno, no por referencia.
 * - Los valores `null` y `undefined` se tratan como equivalentes (ambos representan "vacío").
 *
 * Los valores `from` y `to` se normalizan a tipos compatibles con JSON
 * (Date → ISO string, undefined → null) para garantizar serialización estable.
 *
 * @param before - Snapshot de la entidad antes de la mutación.
 * @param after - Snapshot de la entidad después del save (o el patch enviado).
 * @param trackableFields - Lista blanca explícita de campos a evaluar.
 * @returns Map con un entry por campo cambiado. Vacío si no hubo cambios reales.
 */
export function computeChanges<T extends object>(
    before: T,
    after: Partial<T>,
    trackableFields: ReadonlyArray<keyof T>,
): EntityChanges {
    const changes: EntityChanges = {};

    for (const field of trackableFields) {
        if (!(field in after)) continue;

        const fromValue = before[field];
        const toValue = after[field as keyof Partial<T>];

        if (!areEqual(fromValue, toValue)) {
            changes[field as string] = {
                from: normalize(fromValue),
                to: normalize(toValue),
            };
        }
    }

    return changes;
}

function areEqual(a: unknown, b: unknown): boolean {
    if (a === b) return true;
    if (a == null && b == null) return true;
    if (a instanceof Date && b instanceof Date) {
        return a.getTime() === b.getTime();
    }
    return false;
}

function normalize(value: unknown): unknown {
    if (value === undefined) return null;
    if (value instanceof Date) return value.toISOString();
    return value;
}
