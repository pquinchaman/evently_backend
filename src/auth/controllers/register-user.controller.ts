import { Body, Controller, Post, HttpCode, HttpStatus } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { RegisterDto } from '../dto/register.dto';
import { AuthResponseDto } from '../dto/auth-response.dto';
import { RegisterUserCommand } from '../commands/register-user/register-user.command';

@Controller('auth')
export class RegisterUserController {
    constructor(private readonly commandBus: CommandBus) {}

    @Post('register')
    @HttpCode(HttpStatus.CREATED)
    async register(@Body() registerDto: RegisterDto): Promise<AuthResponseDto> {
        return this.commandBus.execute(
            new RegisterUserCommand({
                firstName: registerDto.firstName,
                lastName: registerDto.lastName,
                email: registerDto.email,
                password: registerDto.password,
            }),
        );
    }
}
