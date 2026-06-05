import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity } from '../domain/entities/user.entity';
import { AuthSessionEntity } from '../domain/entities/auth-session.entity';
import { WorkspaceEntity } from '../domain/entities/workspace.entity';

// Controllers
import {
    RegisterUserController,
    LoginController,
    GetCurrentUserController,
    RefreshTokenController,
    ChangePasswordController,
    UpdateProfileController,
} from './http/controllers';

// Commands
import { RegisterUserHandler } from './commands/register-user/register-user.handler';
import { LoginHandler } from './commands/login/login.handler';
import { RefreshTokenHandler } from './commands/refresh-token/refresh-token.handler';
import { ChangePasswordHandler } from './commands/change-password/change-password.handler';
import { UpdateProfileHandler } from './commands/update-profile/update-profile.handler';
import { SwitchWorkspaceHandler } from './commands/switch-workspace/switch-workspace.handler';

// Queries
import { GetCurrentUserHandler } from './queries/get-current-user/get-current-user.handler';

// Services
import { PasswordHasherService } from './services/password-hasher.service';
import { TokenService } from './services/token.service';
import { RefreshTokenHasherService } from './services/refresh-token-hasher.service';

// Strategies
import { JwtStrategy } from './strategies/jwt.strategy';

const CommandHandlers = [RegisterUserHandler, LoginHandler, RefreshTokenHandler, ChangePasswordHandler, UpdateProfileHandler, SwitchWorkspaceHandler];
const QueryHandlers = [GetCurrentUserHandler];
const HttpControllers = [
    RegisterUserController,
    LoginController,
    GetCurrentUserController,
    RefreshTokenController,
    ChangePasswordController,
    UpdateProfileController,
];

@Module({
    imports: [
        CqrsModule,
        PassportModule,
        TypeOrmModule.forFeature([UserEntity, AuthSessionEntity, WorkspaceEntity]),
        JwtModule.registerAsync({
            imports: [ConfigModule],
            useFactory: async (configService: ConfigService) => ({
                secret: configService.get<string>('JWT_SECRET'),
                signOptions: {
                    expiresIn: configService.get<string>('JWT_ACCESS_EXPIRES_IN', '8h'),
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
        RefreshTokenHasherService,
        JwtStrategy,
    ],
    exports: [JwtStrategy, PassportModule],
})
export class AuthModule {}
