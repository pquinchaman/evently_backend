import { Body, Controller, Post, HttpCode, HttpStatus } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { LoginRequestDto } from '../requests/login.request.dto';
import { LoginResponseDto } from '../responses/login.response.dto';
import { LoginCommand } from '../../commands/login/login.command';
import { SuccessMessage } from '../../../shared/http';

@Controller('auth')
export class LoginController {
    constructor(private readonly commandBus: CommandBus) {}

    @Post('login')
    @HttpCode(HttpStatus.OK)
    @SuccessMessage('Login successful')
    async login(@Body() loginDto: LoginRequestDto): Promise<LoginResponseDto> {
        return this.commandBus.execute(
            new LoginCommand({
                email: loginDto.email,
                password: loginDto.password,
            }),
        );
    }
}
