/**
 * Cursor de paginación del timeline.
 *
 * Identifica el punto donde "se cortó" la página anterior para que la siguiente
 * arranque exactamente abajo, sin saltos ni duplicados — incluso si hay nuevas
 * activities insertadas entre llamadas (la query usa `(created_at, id) <` para
 * mantener consistencia ante ties de timestamp).
 */
export interface TimelineCursor {
    createdAt: string; // ISO string para serialización estable
    id: string;
}

/**
 * Codifica un cursor a base64-url-safe.
 * Se devuelve como string opaco al cliente: el frontend no debe parsearlo.
 */
export function encodeCursor(cursor: TimelineCursor): string {
    const json = JSON.stringify(cursor);
    return Buffer.from(json, 'utf8').toString('base64url');
}

/**
 * Decodifica un cursor recibido del cliente.
 *
 * Retorna `null` si el cursor es inválido (malformado o no es JSON con las
 * keys esperadas). Esto se trata como "empezar desde el principio" — más
 * tolerante que arrojar, evita errores cuando el cliente guarda cursors viejos.
 */
export function decodeCursor(raw: string | undefined): TimelineCursor | null {
    if (!raw) return null;

    try {
        const json = Buffer.from(raw, 'base64url').toString('utf8');
        const parsed = JSON.parse(json) as unknown;

        if (
            typeof parsed === 'object' &&
            parsed !== null &&
            'createdAt' in parsed &&
            'id' in parsed &&
            typeof (parsed as TimelineCursor).createdAt === 'string' &&
            typeof (parsed as TimelineCursor).id === 'string'
        ) {
            return parsed as TimelineCursor;
        }

        return null;
    } catch {
        return null;
    }
}
