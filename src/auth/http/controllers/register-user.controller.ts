import { Body, Controller, Post, HttpCode, HttpStatus } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { RegisterRequestDto } from '../requests/register.request.dto';
import { RegisterUserResponseDto } from '../responses/register-user.response.dto';
import { RegisterUserCommand } from '../../commands/register-user/register-user.command';
import { SuccessMessage } from '../../../shared/http';

@Controller('auth')
export class RegisterUserController {
    constructor(private readonly commandBus: CommandBus) {}

    @Post('register')
    @HttpCode(HttpStatus.CREATED)
    @SuccessMessage('User registered successfully')
    async register(@Body() registerDto: RegisterRequestDto): Promise<RegisterUserResponseDto> {
        const result = await this.commandBus.execute(
            new RegisterUserCommand({
                firstName: registerDto.firstName,
                lastName: registerDto.lastName,
                email: registerDto.email,
                password: registerDto.password,
            }),
        );

        return {
            userId: result.userId,
            email: result.email,
            canLoginNow: result.canLoginNow,
            nextStep: result.nextStep,
        };
    }
}
