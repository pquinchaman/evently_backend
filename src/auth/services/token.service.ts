import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { AccessTokenPayload, RefreshTokenPayload } from '../interfaces/authenticated-user.interface';
import { TokenType } from '../enums';

/**
 * Servicio para generar y verificar tokens JWT.
 *
 * Soporta dos tipos de tokens:
 * - Access tokens: tokens de corta duración para autenticación de requests
 * - Refresh tokens: tokens de larga duración para renovar access tokens
 *
 * Cada tipo de token tiene su propia configuración de expiración y payload específico.
 */
@Injectable()
export class TokenService {
    constructor(
        private readonly jwtService: JwtService,
        private readonly configService: ConfigService,
    ) {}

    /**
     * Genera un access token JWT.
     *
     * @param payload - Payload con información del usuario y sesión
     * @returns Access token firmado
     */
    generateAccessToken(payload: Omit<AccessTokenPayload, 'tokenType'>): string {
        const expiresIn = this.configService.get<string>('JWT_ACCESS_EXPIRES_IN', '15m');

        return this.jwtService.sign(
            {
                ...payload,
                tokenType: TokenType.ACCESS,
            },
            { expiresIn },
        );
    }

    /**
     * Genera un refresh token JWT.
     * 
     * @param payload - Payload con ID de usuario y sesión
     * @returns Refresh token firmado
     */
    generateRefreshToken(payload: Omit<RefreshTokenPayload, 'tokenType'>): string {
        const expiresIn = this.configService.get<string>('JWT_REFRESH_EXPIRES_IN', '7d');

        return this.jwtService.sign(
            {
                ...payload,
                tokenType: TokenType.REFRESH,
            },
            { expiresIn },
        );
    }

    /**
     * Verifica y decodifica un access token.
     *
     * @param token - Access token a verificar
     * @returns Payload decodificado
     * @throws Error si el token es inválido o expirado
     */
    verifyAccessToken(token: string): AccessTokenPayload {
        return this.jwtService.verify<AccessTokenPayload>(token);
    }

    /**
     * Verifica y decodifica un refresh token.
     *
     * @param token - Refresh token a verificar
     * @returns Payload decodificado
     * @throws Error si el token es inválido o expirado
     */
    verifyRefreshToken(token: string): RefreshTokenPayload {
        return this.jwtService.verify<RefreshTokenPayload>(token);
    }
}
