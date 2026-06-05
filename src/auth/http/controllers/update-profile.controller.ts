import { Body, Controller, HttpCode, HttpStatus, Patch, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { JwtAuthGuard, CurrentUser, AuthenticatedUser } from '../../../shared/security';
import { UpdateProfileRequestDto } from '../requests/update-profile.request.dto';
import { UpdateProfileCommand } from '../../commands/update-profile/update-profile.command';
import { UserEntity } from '../../../domain/entities/user.entity';
import { UserResponseDto } from '../responses/user.response.dto';

@Controller('auth')
@UseGuards(JwtAuthGuard)
export class UpdateProfileController {
    constructor(private readonly commandBus: CommandBus) {}

    @Patch('profile')
    @HttpCode(HttpStatus.OK)
    async updateProfile(
        @CurrentUser() user: AuthenticatedUser,
        @Body() dto: UpdateProfileRequestDto,
    ): Promise<{ data: UserResponseDto }> {
        const saved: UserEntity = await this.commandBus.execute(
            new UpdateProfileCommand({
                userId: user.userId,
                firstName: dto.firstName,
                lastName: dto.lastName,
            }),
        );

        return {
            data: {
                id: saved.id,
                firstName: saved.firstName,
                lastName: saved.lastName,
                fullName: saved.fullName,
                email: saved.email,
                createdAt: saved.createdAt,
            },
        };
    }
}
