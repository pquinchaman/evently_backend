import { Controller, Get, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { UserResponseDto } from '../responses/user.response.dto';
import { GetCurrentUserQuery } from '../../queries/get-current-user/get-current-user.query';
import { JwtAuthGuard } from '../guards';
import { CurrentUser } from '../decorators';
import { AuthenticatedUser } from '../../interfaces/authenticated-user.interface';

@Controller('auth')
export class GetCurrentUserController {
    constructor(private readonly queryBus: QueryBus) {}

    @Get('me')
    @UseGuards(JwtAuthGuard)
    async getCurrentUser(@CurrentUser() user: AuthenticatedUser): Promise<UserResponseDto> {
        return this.queryBus.execute(
            new GetCurrentUserQuery({
                userId: user.userId,
            }),
        );
    }
}
