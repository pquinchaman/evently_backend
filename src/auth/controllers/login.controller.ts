import { Body, Controller, Post, HttpCode, HttpStatus } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { LoginDto } from '../dto/login.dto';
import { AuthResponseDto } from '../dto/auth-response.dto';
import { LoginCommand } from '../commands/login/login.command';

@Controller('auth')
export class LoginController {
    constructor(private readonly commandBus: CommandBus) {}

    @Post('login')
    @HttpCode(HttpStatus.OK)
    async login(@Body() loginDto: LoginDto): Promise<AuthResponseDto> {
        return this.commandBus.execute(
            new LoginCommand({
                email: loginDto.email,
                password: loginDto.password,
            }),
        );
    }
}
