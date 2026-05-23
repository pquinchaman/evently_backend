import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RegisterUserCommand } from './register-user.command';
import { UserEntity } from '../../../domain/entities/user.entity';
import { PasswordHasherService } from '../../services/password-hasher.service';
import { RegisterUserResult } from './register-user.result';

@Injectable()
@CommandHandler(RegisterUserCommand)
export class RegisterUserHandler implements ICommandHandler<RegisterUserCommand> {
    constructor(
        @InjectRepository(UserEntity)
        private readonly userRepository: Repository<UserEntity>,
        private readonly passwordHasher: PasswordHasherService,
    ) {}

    async execute(command: RegisterUserCommand): Promise<RegisterUserResult> {
        const { firstName, lastName, email, password } = command.payload;

        // Normalizar email
        const normalizedEmail = email.toLowerCase().trim();

        // Verificar que el email no esté registrado
        const existingUser = await this.userRepository.findOne({
            where: { email: normalizedEmail },
        });

        if (existingUser) {
            throw new ConflictException('El email ya está registrado');
        }

        // Hashear contraseña
        const passwordHash = await this.passwordHasher.hash(password);

        // Crear usuario
        const fullName = `${firstName} ${lastName}`;
        const user = this.userRepository.create({
            firstName,
            lastName,
            fullName,
            email: normalizedEmail,
            passwordHash,
        });

        await this.userRepository.save(user);

        return {
            userId: user.id,
            email: user.email,
            canLoginNow: true,
            nextStep: 'LOGIN',
        };
    }
}
