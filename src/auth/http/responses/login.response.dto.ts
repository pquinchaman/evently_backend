/**
 * DTO de respuesta para login y refresh.
 * Contiene los tokens de autenticación, el tiempo de expiración del access token,
 * y el contexto de workspace activo para que el frontend inicialice su estado.
 */
export class LoginResponseDto {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    workspaceId: string;
    workspaceType: 'personal' | 'team';
}

