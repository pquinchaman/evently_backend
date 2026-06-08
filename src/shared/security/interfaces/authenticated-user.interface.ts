import { TokenType } from '../enums';

export interface AuthenticatedUser {
    userId: string;
    email: string;
    fullName: string;
    workspaceId: string;
    sessionId?: string;
}

/**
 * Payload para access tokens JWT.
 * Contiene información completa del usuario para autenticación de requests.
 */
export interface AccessTokenPayload {
    sub: string;
    email: string;
    fullName: string;
    workspaceId: string;
    sessionId: string;
    tokenType: TokenType.ACCESS;
    iat?: number;
    exp?: number;
}

/**
 * Payload para refresh tokens JWT.
 * Contiene información mínima necesaria para renovar tokens.
 */
export interface RefreshTokenPayload {
    sub: string;
    sessionId: string;
    tokenType: TokenType.REFRESH;
    iat?: number;
    exp?: number;
}
