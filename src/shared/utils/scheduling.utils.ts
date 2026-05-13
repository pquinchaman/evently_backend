import { toZonedTime, fromZonedTime } from 'date-fns-tz';
import { format, parse, startOfDay, differenceInDays } from 'date-fns';

/**
 * Utilidades para manejo de scheduling de eventos con zonas horarias.
 *
 * IMPORTANTE: Estas son utilidades puras de conversión temporal.
 * Para validación de input HTTP, usar EventSchedulePayloadResolver.
 */

/**
 * Resultado de composición de scheduling.
 */
export interface ScheduleResult {
    startsAt: Date;
    endsAt: Date | null;
}

/**
 * Compone fecha, hora y timezone en un objeto Date representando el instante en UTC.
 *
 * Usa date-fns-tz para conversión confiable que maneja correctamente DST
 * y edge cases de timezones.
 *
 * @param date - Fecha en formato YYYY-MM-DD
 * @param time - Hora en formato HH:mm
 * @param timeZone - Zona horaria IANA (ej: 'America/Lima', 'Europe/Madrid')
 * @returns Date representando el instante en UTC
 * @throws Error si el formato no es válido o la timezone no es reconocida
 *
 * @example
 * ```typescript
 * const startsAt = composeScheduleDateTime('2026-10-08', '18:30', 'America/Lima');
 * // Retorna Date en UTC equivalente a 2026-10-08 18:30 en Lima
 * ```
 */
export function composeScheduleDateTime(
    date: string,
    time: string,
    timeZone: string,
): Date {
    // Validar formato de fecha YYYY-MM-DD
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(date)) {
        throw new Error(
            `Invalid date format: ${date}. Expected YYYY-MM-DD`,
        );
    }

    // Validar formato de hora HH:mm
    const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;
    if (!timeRegex.test(time)) {
        throw new Error(
            `Invalid time format: ${time}. Expected HH:mm (24-hour format)`,
        );
    }

    // Validar timezone
    if (!isValidTimeZone(timeZone)) {
        throw new Error(
            `Invalid timezone: ${timeZone}. Must be a valid IANA timezone`,
        );
    }

    try {
        // Crear string de fecha-hora local: YYYY-MM-DD HH:mm
        const localDateTimeString = `${date} ${time}`;
        
        // Parsear el string como un Date (interpretado en timezone local del servidor)
        const parsedDate = parse(localDateTimeString, 'yyyy-MM-dd HH:mm', new Date());
        
        // Convertir esa fecha-hora como si estuviera en la timezone especificada a UTC
        // fromZonedTime toma una fecha que representa tiempo local en una timezone
        // y devuelve el Date UTC equivalente
        const utcDate = fromZonedTime(parsedDate, timeZone);
        
        return utcDate;
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        throw new Error(
            `Failed to convert ${date} ${time} in ${timeZone} to UTC: ${errorMessage}`,
        );
    }
}

/**
 * Compara dos instantes temporales.
 *
 * @param dateA - Primer instante
 * @param dateB - Segundo instante
 * @returns true si dateA es estrictamente posterior a dateB
 */
export function isAfter(dateA: Date, dateB: Date): boolean {
    return dateA.getTime() > dateB.getTime();
}

/**
 * Compara dos instantes temporales.
 *
 * @param dateA - Primer instante
 * @param dateB - Segundo instante
 * @returns true si dateA es estrictamente anterior a dateB
 */
export function isBefore(dateA: Date, dateB: Date): boolean {
    return dateA.getTime() < dateB.getTime();
}

/**
 * Valida que una timezone sea válida.
 *
 * @param timeZone - Zona horaria IANA
 * @returns true si es válida, false si no
 */
export function isValidTimeZone(timeZone: string): boolean {
    try {
        new Intl.DateTimeFormat('en-US', { timeZone });
        return true;
    } catch {
        return false;
    }
}

/**
 * Extrae fecha y hora local desde un Date UTC dado una timezone.
 * Útil para respuestas HTTP o para pre-poblar formularios de edición.
 *
 * @param utcDate - Date en UTC
 * @param timeZone - Zona horaria IANA
 * @returns Objeto con date (YYYY-MM-DD) y time (HH:mm) en timezone local
 *
 * @example
 * ```typescript
 * const { date, time } = extractLocalDateTime(event.startsAt, event.timeZone);
 * // date: '2026-10-08'
 * // time: '18:30'
 * ```
 */
export function extractLocalDateTime(
    utcDate: Date,
    timeZone: string,
): { date: string; time: string } {
    // Convertir UTC a fecha-hora en la timezone especificada
    // toZonedTime toma un Date UTC y lo convierte a la timezone local
    const zonedDate = toZonedTime(utcDate, timeZone);
    
    // Formatear componentes
    const dateStr = format(zonedDate, 'yyyy-MM-dd');
    const timeStr = format(zonedDate, 'HH:mm');

    return { date: dateStr, time: timeStr };
}

/**
 * Calcula días de calendario restantes hasta el inicio del evento.
 * 
 * Usa la timezone del evento como referencia para normalizar ambas fechas
 * (startsAt y now) a inicio del día y calcular diferencia en días.
 * 
 * Esto garantiza consistencia temporal: independientemente de la timezone
 * del cliente que consulte, el cálculo siempre usa la timezone del evento.
 *
 * @param startsAt - Date UTC del inicio del evento
 * @param timeZone - Zona horaria IANA del evento
 * @param now - Date de referencia (por defecto: new Date())
 * @returns Número de días de calendario hasta el evento (puede ser negativo si ya pasó)
 *
 * @example
 * ```typescript
 * // Evento el 2026-05-20 18:30 America/Lima
 * // Consultado el 2026-05-15 10:00 America/Lima
 * const days = calculateDaysRemaining(startsAt, 'America/Lima');
 * // Retorna 5 (días de calendario: 15, 16, 17, 18, 19 → 20)
 * ```
 */
export function calculateDaysRemaining(
    startsAt: Date,
    timeZone: string,
    now: Date = new Date(),
): number {
    // Convertir ambas fechas a la timezone del evento
    const eventDateInZone = toZonedTime(startsAt, timeZone);
    const nowInZone = toZonedTime(now, timeZone);
    
    // Normalizar ambas a inicio del día
    const eventDayStart = startOfDay(eventDateInZone);
    const todayStart = startOfDay(nowInZone);
    
    // Calcular diferencia en días de calendario
    return differenceInDays(eventDayStart, todayStart);
}