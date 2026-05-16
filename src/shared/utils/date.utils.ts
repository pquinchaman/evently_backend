/**
 * Utilidades para manejo de fechas.
 * 
 * IMPORTANTE: Para campos de tipo "date" (fecha calendario sin hora),
 * estas funciones evitan problemas de zona horaria al convertir entre
 * strings YYYY-MM-DD y objetos Date.
 */

/**
 * Parsea un string en formato YYYY-MM-DD a un objeto Date.
 * 
 * A diferencia de `new Date(dateString)`, esta función construye
 * la fecha usando componentes locales, evitando conversiones de zona horaria.
 * 
 * La hora se establece a mediodía (12:00:00) para evitar problemas con
 * cambios de horario de verano.
 * 
 * @param dateString - Fecha en formato YYYY-MM-DD
 * @returns Objeto Date representando la fecha a mediodía hora local
 * @throws Error si el formato no es válido
 * 
 * @example
 * ```typescript
 * const date = parseDateOnly('2026-10-08');
 * // Date representa 8 de octubre de 2026 a las 12:00:00 hora local
 * ```
 */
export function parseDateOnly(dateString: string): Date {
    const parts = dateString.split('-');
    
    if (parts.length !== 3) {
        throw new Error(`Invalid date format: ${dateString}. Expected YYYY-MM-DD`);
    }
    
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1; // Meses en JS son 0-indexed
    const day = parseInt(parts[2], 10);
    
    if (isNaN(year) || isNaN(month) || isNaN(day)) {
        throw new Error(`Invalid date components in: ${dateString}`);
    }
    
    // Crear fecha a mediodía para evitar problemas con DST
    return new Date(year, month, day, 12, 0, 0, 0);
}

/**
 * Formatea un objeto Date a string YYYY-MM-DD.
 * 
 * Usa componentes locales del Date para evitar conversiones de zona horaria.
 * 
 * @param date - Objeto Date a formatear
 * @returns String en formato YYYY-MM-DD
 * 
 * @example
 * ```typescript
 * const date = new Date(2026, 9, 8); // 8 de octubre de 2026
 * const str = formatDateOnly(date); // '2026-10-08'
 * ```
 */
export function formatDateOnly(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    return `${year}-${month}-${day}`;
}

/**
 * TypeORM ValueTransformer para columnas de tipo 'date'.
 * 
 * Convierte entre Date (aplicación) y string YYYY-MM-DD (base de datos)
 * sin problemas de zona horaria.
 * 
 * @example
 * ```typescript
 * @Column({ 
 *   name: 'event_date', 
 *   type: 'date',
 *   transformer: dateOnlyTransformer
 * })
 * eventDate: Date;
 * ```
 */

export const dateOnlyTransformer = {
    /**
     * Transforma Date a string YYYY-MM-DD antes de guardar en DB
     */
    to(value: Date | null | undefined): string | null {
        if (!value) return null;
        return formatDateOnly(value);
    },

    /**
     * Transforma string YYYY-MM-DD de DB a Date
     */
    from(value: string | null | undefined): Date | null {
        if (!value) return null;
        return parseDateOnly(value);
    },
};

export const toIsoTimestamp = ({ value }: { value: unknown }): string | null => {
    if (!value) return null;
    if (typeof value === 'string') return value;
    return value instanceof Date ? value.toISOString() : new Date(value as string).toISOString();
};