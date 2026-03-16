import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

/**
 * Servicio para hashear y comparar refresh tokens.
 *
 * Similar a PasswordHasherService pero diseñado específicamente para refresh tokens.
 * Aunque se podría reutilizar PasswordHasherService, mantenerlos separados permite
 * ajustar el número de rondas de salt de forma independiente si fuera necesario.
 */
@Injectable()
export class RefreshTokenHasherService {
    private readonly saltRounds = 10;

    /**
     * Hashea un refresh token usando bcrypt.
     *
     * @param token - El refresh token a hashear
     * @returns Hash del token
     */
    async hash(token: string): Promise<string> {
        return bcrypt.hash(token, this.saltRounds);
    }

    /**
     * Compara un refresh token con su hash.
     *
     * @param token - El refresh token en texto plano
     * @param hashedToken - El hash almacenado
     * @returns true si coinciden, false en caso contrario
     */
    async compare(token: string, hashedToken: string): Promise<boolean> {
        return bcrypt.compare(token, hashedToken);
    }
}
