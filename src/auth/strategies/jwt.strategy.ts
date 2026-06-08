import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectDataSource } from '@nestjs/typeorm';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { DataSource } from 'typeorm';
import { AuthenticatedUser, AccessTokenPayload, TokenType } from '../../shared/security';
import { WorkspaceEntity } from '../../domain/entities/workspace.entity';
import { WorkspaceMemberEntity } from '../../domain/entities/workspace-member.entity';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor(
        private readonly configService: ConfigService,
        @InjectDataSource() private readonly dataSource: DataSource,
    ) {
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

        if (payload.tokenType !== TokenType.ACCESS) {
            throw new UnauthorizedException('Solo se permiten access tokens para autenticación');
        }

        await this.assertWorkspaceMembership(payload.sub, payload.workspaceId);

        return {
            userId: payload.sub,
            email: payload.email,
            fullName: payload.fullName,
            workspaceId: payload.workspaceId,
            sessionId: payload.sessionId,
        };
    }

    private async assertWorkspaceMembership(userId: string, workspaceId: string): Promise<void> {
        const workspace = await this.dataSource
            .getRepository(WorkspaceEntity)
            .findOne({ where: { id: workspaceId }, select: { ownerId: true } });

        if (!workspace) {
            throw new UnauthorizedException('Workspace activo no encontrado');
        }

        if (workspace.ownerId === userId) return;

        const member = await this.dataSource
            .getRepository(WorkspaceMemberEntity)
            .findOne({ where: { workspaceId, userId } });

        if (!member) {
            throw new UnauthorizedException('Sin acceso al workspace activo');
        }
    }
}
