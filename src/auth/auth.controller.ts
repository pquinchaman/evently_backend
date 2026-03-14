import { Body, Controller, Get, Post, UseGuards, HttpCode, HttpStatus } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { AuthResponseDto, UserResponseDto } from './dto/auth-response.dto';
import { RegisterUserCommand } from './commands/register-user/register-user.command';
import { LoginCommand } from './commands/login/login.command';
import { GetCurrentUserQuery } from './queries/get-current-user/get-current-user.query';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { CurrentUser } from './decorators/current-user.decorator';
import { AuthenticatedUser } from './interfaces/authenticated-user.interface';

@Controller('auth')
export class AuthController {
    constructor(
        private readonly commandBus: CommandBus,
        private readonly queryBus: QueryBus,
    ) {}

    @Post('register')
    @HttpCode(HttpStatus.CREATED)
    async register(@Body() registerDto: RegisterDto): Promise<AuthResponseDto> {
        const command = new RegisterUserCommand(
            registerDto.firstName,
            registerDto.lastName,
            registerDto.email,
            registerDto.password,
        );
        return this.commandBus.execute(command);
    }

    @Post('login')
    @HttpCode(HttpStatus.OK)
    async login(@Body() loginDto: LoginDto): Promise<AuthResponseDto> {
        const command = new LoginCommand(loginDto.email, loginDto.password);
        return this.commandBus.execute(command);
    }

    @Get('me')
    @UseGuards(JwtAuthGuard)
    async getCurrentUser(@CurrentUser() user: AuthenticatedUser): Promise<UserResponseDto> {
        const query = new GetCurrentUserQuery(user.userId);
        return this.queryBus.execute(query);
    }
}
