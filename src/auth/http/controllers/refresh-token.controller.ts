import { Body, Controller, Post, HttpCode, HttpStatus } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { RefreshTokenRequestDto } from '../requests/refresh-token.request.dto';
import { LoginResponseDto } from '../responses/login.response.dto';
import { RefreshTokenCommand } from '../../commands/refresh-token/refresh-token.command';

/**
 * Controlador para renovar tokens de acceso.
 * 
 * Permite a los clientes renovar su access token usando un refresh token válido.
 */
@Controller('auth')
export class RefreshTokenController {
    constructor(private readonly commandBus: CommandBus) {}

    /**
     * Renueva el access token usando un refresh token.
     * 
     * El refresh token se rota automáticamente: el anterior se invalida
     * y se genera uno nuevo junto con un nuevo access token.
     * 
     * @param dto - DTO con el refresh token
     * @returns Nuevos tokens (access token y refresh token)
     */
    @Post('refresh')
    @HttpCode(HttpStatus.OK)
    async refresh(@Body() dto: RefreshTokenRequestDto): Promise<LoginResponseDto> {
        return this.commandBus.execute(
            new RefreshTokenCommand({
                refreshToken: dto.refreshToken,
            }),
        );
    }
}
