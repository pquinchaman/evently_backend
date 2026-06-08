import { Controller, Get, Param } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { FindEventByShareTokenQuery } from '../../queries/find-event-by-share-token/find-event-by-share-token.query';
import { FindEventByShareTokenResult } from '../../queries/find-event-by-share-token/find-event-by-share-token.result';

@Controller('p/event')
export class GetEventByShareTokenController {
    constructor(private readonly queryBus: QueryBus) {}

    @Get(':token')
    async get(@Param('token') token: string): Promise<FindEventByShareTokenResult> {
        return this.queryBus.execute(new FindEventByShareTokenQuery(token));
    }
}
