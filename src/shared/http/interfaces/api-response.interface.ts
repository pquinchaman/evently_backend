/**
 * Respuesta HTTP exitosa estandarizada.
 * Envuelve cualquier DTO de éxito con metadata uniforme.
 *
 * @template T - Tipo del payload de negocio (ejemplo: CreateEventResponseDto)
 */
export interface ApiSuccessResponse<T> {
    /**
     * Indica que la operación fue exitosa
     */
    success: true;

    /**
     * Código HTTP de respuesta
     */
    statusCode: number;

    /**
     * Mensaje descriptivo de la operación
     */
    message: string;

    /**
     * Payload de negocio (DTO de respuesta del endpoint)
     */
    data: T;

    /**
     * Metadatos opcionales (ej: paginación)
     */
    meta?: Record<string, unknown>;

    /**
     * Timestamp ISO 8601 de la respuesta
     */
    timestamp: string;

    /**
     * Ruta del endpoint que generó la respuesta
     */
    path: string;
}

/**
 * Detalle de un error específico (validación o negocio)
 */
export interface ApiErrorDetail {
    /**
     * Código de error (opcional)
     */
    code?: string;

    /**
     * Campo que causó el error (para validaciones)
     */
    field?: string;

    /**
     * Mensaje descriptivo del error
     */
    message: string;
}

/**
 * Respuesta HTTP de error estandarizada.
 * Unifica validaciones, errores de negocio y errores inesperados.
 */
export interface ApiErrorResponse {
    /**
     * Indica que la operación falló
     */
    success: false;

    /**
     * Código HTTP de error
     */
    statusCode: number;

    /**
     * Mensaje principal del error
     */
    message: string;

    /**
     * Lista opcional de errores específicos (ej: validaciones)
     */
    errors?: ApiErrorDetail[];

    /**
     * Timestamp ISO 8601 del error
     */
    timestamp: string;

    /**
     * Ruta del endpoint que generó el error
     */
    path: string;
}
