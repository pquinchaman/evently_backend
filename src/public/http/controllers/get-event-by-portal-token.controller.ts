import { Controller, Get, Param } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { FindEventByPortalTokenQuery } from '../../queries/find-event-by-portal-token/find-event-by-portal-token.query';
import { FindEventByPortalTokenResult } from '../../queries/find-event-by-portal-token/find-event-by-portal-token.result';

@Controller('p/event')
export class GetEventByPortalTokenController {
    constructor(private readonly queryBus: QueryBus) {}

    @Get(':token')
    async get(@Param('token') token: string): Promise<FindEventByPortalTokenResult> {
        return this.queryBus.execute(new FindEventByPortalTokenQuery(token));
    }
}
