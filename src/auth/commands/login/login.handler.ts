import { UnauthorizedException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LoginCommand } from './login.command';
import { UserEntity } from '../../../domain/entities/user.entity';
import { AuthSessionEntity } from '../../../domain/entities/auth-session.entity';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { WorkspaceType } from '../../../domain/enums/workspace-type.enum';
import { PasswordHasherService } from '../../services/password-hasher.service';
import { TokenService } from '../../services/token.service';
import { RefreshTokenHasherService } from '../../services/refresh-token-hasher.service';
import { LoginResponseDto } from '../../http/responses/login.response.dto';
import { v4 as uuidv4 } from 'uuid';

@CommandHandler(LoginCommand)
export class LoginHandler implements ICommandHandler<LoginCommand> {
    constructor(
        @InjectRepository(UserEntity)
        private readonly userRepository: Repository<UserEntity>,
        @InjectRepository(AuthSessionEntity)
        private readonly sessionRepository: Repository<AuthSessionEntity>,
        @InjectRepository(WorkspaceEntity)
        private readonly workspaceRepository: Repository<WorkspaceEntity>,
        private readonly passwordHasher: PasswordHasherService,
        private readonly tokenService: TokenService,
        private readonly refreshTokenHasher: RefreshTokenHasherService,
    ) {}

    async execute(command: LoginCommand): Promise<LoginResponseDto> {
        const { email, password } = command.payload;

        // Normalizar email
        const normalizedEmail = email.toLowerCase().trim();

        // Buscar usuario incluyendo el passwordHash (select: false en la entidad)
        const user = await this.userRepository
            .createQueryBuilder('user')
            .addSelect('user.passwordHash')
            .where('user.email = :email', { email: normalizedEmail })
            .getOne();

        if (!user) {
            throw new UnauthorizedException('Credenciales inválidas');
        }

        // Verificar contraseña
        const isPasswordValid = await this.passwordHasher.compare(
            password,
            user.passwordHash,
        );

        if (!isPasswordValid) {
            throw new UnauthorizedException('Credenciales inválidas');
        }

        // Generar session ID
        const sessionId = uuidv4();

        // Generar refresh token
        const refreshToken = this.tokenService.generateRefreshToken({
            sub: user.id,
            sessionId,
        });

        // Hashear el refresh token
        const refreshTokenHash = await this.refreshTokenHasher.hash(refreshToken);

        // Calcular fecha de expiración del refresh token (7 días por defecto)
        const expiresIn = process.env.JWT_REFRESH_EXPIRES_IN || '30d';
        const expiresAt = this.calculateExpirationDate(expiresIn);

        // Crear sesión en base de datos
        const session = this.sessionRepository.create({
            id: sessionId,
            userId: user.id,
            refreshTokenHash,
            expiresAt,
        });

        await this.sessionRepository.save(session);

        // Obtener workspace personal del usuario
        const workspace = await this.workspaceRepository.findOne({
            where: { ownerId: user.id, type: WorkspaceType.PERSONAL },
            select: { id: true, type: true },
        });

        if (!workspace) {
            throw new UnauthorizedException('Workspace personal no encontrado');
        }

        // Generar access token
        const accessToken = this.tokenService.generateAccessToken({
            sub: user.id,
            email: user.email,
            fullName: user.fullName,
            workspaceId: workspace.id,
            sessionId,
        });

        // Calcular tiempo de expiración del access token en segundos
        const accessExpiresIn = process.env.JWT_ACCESS_EXPIRES_IN || '8h';
        const expiresInSeconds = this.parseExpirationToSeconds(accessExpiresIn);

        return {
            accessToken,
            refreshToken,
            expiresIn: expiresInSeconds,
            workspaceId: workspace.id,
            workspaceType: workspace.type,
        };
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
