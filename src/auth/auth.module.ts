import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity } from '../domain/entities/user.entity';

// Controllers
import {
    RegisterUserController,
    LoginController,
    GetCurrentUserController,
} from './http/controllers';

// Commands
import { RegisterUserHandler } from './commands/register-user/register-user.handler';
import { LoginHandler } from './commands/login/login.handler';

// Queries
import { GetCurrentUserHandler } from './queries/get-current-user/get-current-user.handler';

// Services
import { PasswordHasherService } from './services/password-hasher.service';
import { TokenService } from './services/token.service';

// Strategies
import { JwtStrategy } from './strategies/jwt.strategy';

const CommandHandlers = [RegisterUserHandler, LoginHandler];
const QueryHandlers = [GetCurrentUserHandler];
const HttpControllers = [
    RegisterUserController,
    LoginController,
    GetCurrentUserController,
];

@Module({
    imports: [
        CqrsModule,
        PassportModule,
        TypeOrmModule.forFeature([UserEntity]),
        JwtModule.registerAsync({
            imports: [ConfigModule],
            useFactory: async (configService: ConfigService) => ({
                secret: configService.get<string>('JWT_SECRET'),
                signOptions: {
                    expiresIn: configService.get<string>('JWT_EXPIRES_IN', '7d'),
                },
            }),
            inject: [ConfigService],
        }),
    ],
    controllers: HttpControllers,
    providers: [
        ...CommandHandlers,
        ...QueryHandlers,
        PasswordHasherService,
        TokenService,
        JwtStrategy,
    ],
    exports: [JwtStrategy, PassportModule],
})
export class AuthModule {}
