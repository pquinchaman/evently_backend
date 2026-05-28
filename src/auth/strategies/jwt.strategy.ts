import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthenticatedUser, AccessTokenPayload, TokenType } from '../../shared/security';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor(private readonly configService: ConfigService) {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: configService.get<string>('JWT_SECRET'),
        });
    }

    async validate(payload: AccessTokenPayload): Promise<AuthenticatedUser> {
        if (!payload.sub || !payload.email) {
            throw new UnauthorizedException('Token inválido');
        }

        // Validar que sea un access token
        if (payload.tokenType !== TokenType.ACCESS) {
            throw new UnauthorizedException('Solo se permiten access tokens para autenticación');
        }

        return {
            userId: payload.sub,
            email: payload.email,
            fullName: payload.fullName,
            workspaceId: payload.workspaceId,
            sessionId: payload.sessionId,
        };
    }
}
