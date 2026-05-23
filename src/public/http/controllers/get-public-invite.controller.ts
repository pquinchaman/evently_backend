import { Controller, Get, HttpCode, HttpStatus, Param } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { SuccessMessage } from '../../../shared/http';
import { GetPublicInviteQuery } from '../../queries/get-public-invite/get-public-invite.query';
import { GetPublicInviteResult } from '../../queries/get-public-invite/get-public-invite.result';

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
