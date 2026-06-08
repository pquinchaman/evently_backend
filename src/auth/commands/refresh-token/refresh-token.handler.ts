import { UnauthorizedException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { RefreshTokenCommand } from './refresh-token.command';
import { AuthSessionEntity } from '../../../domain/entities/auth-session.entity';
import { UserEntity } from '../../../domain/entities/user.entity';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { WorkspaceType } from '../../../domain/enums/workspace-type.enum';
import { TokenService } from '../../services/token.service';
import { RefreshTokenHasherService } from '../../services/refresh-token-hasher.service';
import { LoginResponseDto } from '../../http/responses/login.response.dto';
import { TokenType } from '../../../shared/security/enums/token-type.enum';
import { v4 as uuidv4 } from 'uuid';

/**
 * Handler para renovar tokens de acceso usando un refresh token.
 *
 * Implementa rotación de refresh tokens: cada vez que se usa un refresh token,
 * se invalida y se genera uno nuevo. Esto mitiga el riesgo de robo de tokens.
 *
 * Flujo:
 * 1. Verifica la firma del refresh token JWT
 * 2. Valida que sea de tipo 'refresh'
 * 3. Busca la sesión en base de datos
 * 4. Compara el hash del token
 * 5. Valida que no esté revocado ni expirado
 * 6. Genera nuevo refresh token y actualiza la sesión
 * 7. Genera nuevo access token
 * 8. Retorna ambos tokens
 */
@CommandHandler(RefreshTokenCommand)
export class RefreshTokenHandler implements ICommandHandler<RefreshTokenCommand> {
    constructor(
        @InjectRepository(AuthSessionEntity)
        private readonly sessionRepository: Repository<AuthSessionEntity>,
        @InjectRepository(UserEntity)
        private readonly userRepository: Repository<UserEntity>,
        @InjectRepository(WorkspaceEntity)
        private readonly workspaceRepository: Repository<WorkspaceEntity>,
        private readonly tokenService: TokenService,
        private readonly refreshTokenHasher: RefreshTokenHasherService,
        private readonly dataSource: DataSource,
    ) {}

    async execute(command: RefreshTokenCommand): Promise<LoginResponseDto> {
        const { refreshToken } = command.payload;

        // Paso 1: Verificar firma y decodificar el refresh token
        let decoded;
        try {
            decoded = this.tokenService.verifyRefreshToken(refreshToken);
        } catch (error) {
            throw new UnauthorizedException('Refresh token inválido o expirado');
        }

        // Paso 2: Validar que sea un refresh token
        if (decoded.tokenType !== TokenType.REFRESH) {
            throw new UnauthorizedException('El token proporcionado no es un refresh token');
        }

        // Paso 3: Buscar la sesión en base de datos
        const session = await this.sessionRepository.findOne({
            where: { id: decoded.sessionId },
            relations: ['user'],
        });

        if (!session) {
            throw new UnauthorizedException('Sesión no encontrada');
        }

        // Paso 4: Comparar el hash del token
        const isValidToken = await this.refreshTokenHasher.compare(
            refreshToken,
            session.refreshTokenHash,
        );

        if (!isValidToken) {
            // Posible reuso de token - revocar la sesión
            await this.sessionRepository.update(
                { id: session.id },
                { revokedAt: new Date() },
            );
            throw new UnauthorizedException('Refresh token inválido');
        }

        // Paso 5: Validar que no esté revocado
        if (session.revokedAt) {
            throw new UnauthorizedException('La sesión ha sido revocada');
        }

        // Paso 6: Validar que no esté expirado
        if (session.expiresAt < new Date()) {
            throw new UnauthorizedException('La sesión ha expirado');
        }

        // Paso 7: Validar que el usuario existe
        if (!session.user) {
            throw new UnauthorizedException('Usuario no encontrado');
        }

        // Paso 8: Rotar tokens dentro de una transacción
        return await this.dataSource.transaction(async (manager) => {
            const sessionRepo = manager.getRepository(AuthSessionEntity);

            // Generar nuevo refresh token
            const newSessionId = uuidv4();
            const newRefreshToken = this.tokenService.generateRefreshToken({
                sub: session.userId,
                sessionId: newSessionId,
            });
            const newRefreshTokenHash = await this.refreshTokenHasher.hash(newRefreshToken);

            // Calcular nueva fecha de expiración (7 días por defecto)
            const expiresIn = process.env.JWT_REFRESH_EXPIRES_IN || '30d';
            const expiresAt = this.calculateExpirationDate(expiresIn);

            // Crear nueva sesión conservando el workspace activo
            const newSession = sessionRepo.create({
                id: newSessionId,
                userId: session.userId,
                refreshTokenHash: newRefreshTokenHash,
                expiresAt,
                lastUsedAt: new Date(),
                userAgent: session.userAgent,
                ipAddress: session.ipAddress,
                workspaceId: session.workspaceId ?? null,
            });

            await sessionRepo.save(newSession);

            // Marcar la sesión anterior como reemplazada
            await sessionRepo.update(
                { id: session.id },
                {
                    revokedAt: new Date(),
                    replacedBySessionId: newSessionId,
                },
            );

            // Resolver workspace activo: usar el del switch si existe, si no el personal
            let workspaceId: string;
            let workspaceType: 'personal' | 'team';
            if (session.workspaceId) {
                const activeWorkspace = await this.workspaceRepository.findOne({
                    where: { id: session.workspaceId },
                    select: { id: true, type: true },
                });
                if (!activeWorkspace) {
                    throw new UnauthorizedException('Workspace no encontrado');
                }
                workspaceId = activeWorkspace.id;
                workspaceType = activeWorkspace.type;
            } else {
                const personalWorkspace = await this.workspaceRepository.findOne({
                    where: { ownerId: session.user.id, type: WorkspaceType.PERSONAL },
                    select: { id: true, type: true },
                });

                if (!personalWorkspace) {
                    throw new UnauthorizedException('Workspace personal no encontrado');
                }

                workspaceId = personalWorkspace.id;
                workspaceType = personalWorkspace.type;
            }

            // Generar nuevo access token
            const accessToken = this.tokenService.generateAccessToken({
                sub: session.user.id,
                email: session.user.email,
                fullName: session.user.fullName,
                workspaceId,
                sessionId: newSessionId,
            });

            // Calcular tiempo de expiración del access token en segundos
            const accessExpiresIn = process.env.JWT_ACCESS_EXPIRES_IN || '8h';
            const expiresInSeconds = this.parseExpirationToSeconds(accessExpiresIn);

            return {
                accessToken,
                refreshToken: newRefreshToken,
                expiresIn: expiresInSeconds,
                workspaceId,
                workspaceType,
            };
        });
    }

    /**
     * Calcula la fecha de expiración basándose en un string de formato.
     */
    private calculateExpirationDate(expiresIn: string): Date {
        const date = new Date();
        const match = expiresIn.match(/^(\d+)([dhm])$/);

        if (!match) {
            // Por defecto 7 días
            date.setDate(date.getDate() + 7);
            return date;
        }

        const value = parseInt(match[1], 10);
        const unit = match[2];

        switch (unit) {
            case 'd':
                date.setDate(date.getDate() + value);
                break;
            case 'h':
                date.setHours(date.getHours() + value);
                break;
            case 'm':
                date.setMinutes(date.getMinutes() + value);
                break;
        }

        return date;
    }

    /**
     * Convierte un string de expiración a segundos.
     */
    private parseExpirationToSeconds(expiresIn: string): number {
        const match = expiresIn.match(/^(\d+)([dhms])$/);

        if (!match) {
            return 900; // 15 minutos por defecto
        }

        const value = parseInt(match[1], 10);
        const unit = match[2];

        switch (unit) {
            case 'd':
                return value * 24 * 60 * 60;
            case 'h':
                return value * 60 * 60;
            case 'm':
                return value * 60;
            case 's':
                return value;
            default:
                return 900;
        }
    }
}
