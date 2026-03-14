import { UnauthorizedException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LoginCommand } from './login.command';
import { UserEntity } from '../../../domain/entities/user.entity';
import { PasswordHasherService } from '../../services/password-hasher.service';
import { TokenService } from '../../services/token.service';
import { AuthResponseDto, UserResponseDto } from '../../dto/auth-response.dto';

@CommandHandler(LoginCommand)
export class LoginHandler implements ICommandHandler<LoginCommand> {
    constructor(
        @InjectRepository(UserEntity)
        private readonly userRepository: Repository<UserEntity>,
        private readonly passwordHasher: PasswordHasherService,
        private readonly tokenService: TokenService,
    ) {}

    async execute(command: LoginCommand): Promise<AuthResponseDto> {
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

        // Generar token
        const accessToken = this.tokenService.generateAccessToken({
            sub: user.id,
            email: user.email,
            fullName: user.fullName,
        });

        // Construir respuesta
        const userResponse: UserResponseDto = {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            fullName: user.fullName,
            email: user.email,
            createdAt: user.createdAt,
        };

        return {
            accessToken,
            user: userResponse,
        };
    }
}
