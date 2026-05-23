import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { SuccessMessage } from '../../../shared/http';
import { ChangePasswordRequestDto } from '../requests/change-password.request.dto';
import { ChangePasswordCommand } from '../../commands/change-password/change-password.command';

@Controller('auth')
export class ChangePasswordController {
    constructor(private readonly commandBus: CommandBus) {}

    @Post('change-password')
    @HttpCode(HttpStatus.OK)
    @UseGuards(JwtAuthGuard)
    @SuccessMessage('Contraseña actualizada exitosamente')
    async changePassword(
        @CurrentUser() user: AuthenticatedUser,
        @Body() dto: ChangePasswordRequestDto,
    ): Promise<void> {
        await this.commandBus.execute(
            new ChangePasswordCommand({
                userId: user.userId,
                currentPassword: dto.currentPassword,
                newPassword: dto.newPassword,
            }),
        );
    }
}
