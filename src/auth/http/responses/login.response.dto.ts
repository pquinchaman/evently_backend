/**
 * DTO de respuesta para login y refresh.
 * Contiene los tokens de autenticación y el tiempo de expiración del access token.
 */
export class LoginResponseDto {
    accessToken: string;
    refreshToken: string;
    expiresIn: number; // Tiempo de expiración en segundos
}

