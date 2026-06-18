import { Controller, Get, HttpCode, HttpStatus, Param, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { SuccessMessage } from '../../../shared/http';
import { GetPublicInviteQuery } from '../../queries/get-public-invite/get-public-invite.query';
import { GetPublicInviteResult } from '../../queries/get-public-invite/get-public-invite.result';

@UseGuards(ThrottlerGuard)
@Throttle({ default: { ttl: 60_000, limit: 20 } })
@Controller('public/invite')
export class GetPublicInviteController {
    constructor(private readonly queryBus: QueryBus) {}

    @Get(':invitationCode')
    @HttpCode(HttpStatus.OK)
    @SuccessMessage('Invitation retrieved successfully')
    async get(@Param('invitationCode') invitationCode: string): Promise<GetPublicInviteResult> {
        return this.queryBus.execute(new GetPublicInviteQuery(invitationCode));
    }
}
