import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InvitationGroupEntity } from '../domain/entities/invitation-group.entity';
import { GuestEntity } from '../domain/entities/guest.entity';
import { RsvpEntity } from '../domain/entities/rsvp.entity';
import { EventEntity } from '../domain/entities/event.entity';
import { ClientPortalTokenEntity } from '../domain/entities/client-portal-token.entity';
import { ActivityModule } from '../activity/activity.module';

import { GetPublicInviteHandler } from './queries/get-public-invite/get-public-invite.handler';
import { FindEventByPortalTokenHandler } from './queries/find-event-by-portal-token/find-event-by-portal-token.handler';
import { SubmitPublicRsvpHandler } from './commands/submit-public-rsvp/submit-public-rsvp.handler';
import { GetPublicInviteController } from './http/controllers/get-public-invite.controller';
import { GetEventByPortalTokenController } from './http/controllers/get-event-by-portal-token.controller';
import { SubmitPublicRsvpController } from './http/controllers/submit-public-rsvp.controller';

@Module({
    imports: [
        CqrsModule,
        TypeOrmModule.forFeature([InvitationGroupEntity, GuestEntity, RsvpEntity, EventEntity, ClientPortalTokenEntity]),
        ActivityModule,
    ],
    controllers: [GetPublicInviteController, SubmitPublicRsvpController, GetEventByPortalTokenController],
    providers: [GetPublicInviteHandler, SubmitPublicRsvpHandler, FindEventByPortalTokenHandler],
})
export class PublicModule {}
