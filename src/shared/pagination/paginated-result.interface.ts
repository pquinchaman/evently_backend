/**
 * Resultado paginado estándar para queries que devuelven listados.
 * Contrato de aplicación, no acoplado a HTTP.
 *
 * @template T - Tipo de los items en el resultado
 */
export interface PaginatedResult<T> {
    /**
     * Items de la página actual
     */
    items: T[];

    /**
     * Información de paginación
     */
    pagination: PaginationInfo;
}

/**
 * Información de paginación que acompaña a los items
 */
export interface PaginationInfo {
    /**
     * Total de items que cumplen los criterios de búsqueda
     */
    totalItems: number;

    /**
     * Página actual (1-indexed)
     */
    page: number;

    /**
     * Cantidad de items por página
     */
    pageSize: number;

    /**
     * Total de páginas disponibles
     */
    totalPages: number;
}
