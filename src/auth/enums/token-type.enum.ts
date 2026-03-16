/**
 * Tipos de tokens JWT soportados en el sistema de autenticación
 */
export enum TokenType {
    /**
     * Token de acceso - usado para autenticar requests a endpoints protegidos
     */
    ACCESS = 'access',

    /**
     * Token de refresco - usado exclusivamente para obtener nuevos access tokens
     */
    REFRESH = 'refresh',
}
