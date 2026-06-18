import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { FindEventByShareTokenQuery } from '../../queries/find-event-by-share-token/find-event-by-share-token.query';
import { FindEventByShareTokenResult } from '../../queries/find-event-by-share-token/find-event-by-share-token.result';

@UseGuards(ThrottlerGuard)
@Throttle({ default: { ttl: 60_000, limit: 30 } })
@Controller('p/event')
export class GetEventByShareTokenController {
    constructor(private readonly queryBus: QueryBus) {}

    @Get(':token')
    async get(@Param('token') token: string): Promise<FindEventByShareTokenResult> {
        return this.queryBus.execute(new FindEventByShareTokenQuery(token));
    }
}
