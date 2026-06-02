import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InvitationGroupEntity } from '../domain/entities/invitation-group.entity';
import { GuestEntity } from '../domain/entities/guest.entity';
import { RsvpEntity } from '../domain/entities/rsvp.entity';
import { EventEntity } from '../domain/entities/event.entity';
import { EventShareLinkEntity } from '../domain/entities/event-share-link.entity';
import { ActivityModule } from '../activity/activity.module';

import { GetPublicInviteHandler } from './queries/get-public-invite/get-public-invite.handler';
import { FindEventByShareTokenHandler } from './queries/find-event-by-share-token/find-event-by-share-token.handler';
import { SubmitPublicRsvpHandler } from './commands/submit-public-rsvp/submit-public-rsvp.handler';
import { GetPublicInviteController } from './http/controllers/get-public-invite.controller';
import { GetEventByShareTokenController } from './http/controllers/get-event-by-share-token.controller';
import { SubmitPublicRsvpController } from './http/controllers/submit-public-rsvp.controller';

@Module({
    imports: [
        CqrsModule,
        TypeOrmModule.forFeature([InvitationGroupEntity, GuestEntity, RsvpEntity, EventEntity, EventShareLinkEntity]),
        ActivityModule,
    ],
    controllers: [GetPublicInviteController, SubmitPublicRsvpController, GetEventByShareTokenController],
    providers: [GetPublicInviteHandler, SubmitPublicRsvpHandler, FindEventByShareTokenHandler],
})
export class PublicModule {}
