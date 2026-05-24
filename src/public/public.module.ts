import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { InvitationGroupEntity } from '../domain/entities/invitation-group.entity';
import { GuestEntity } from '../domain/entities/guest.entity';
import { RsvpEntity } from '../domain/entities/rsvp.entity';
import { EventActivityModule } from '../activity/event-activity.module';

import { GetPublicInviteHandler } from './queries/get-public-invite/get-public-invite.handler';
import { SubmitPublicRsvpHandler } from './commands/submit-public-rsvp/submit-public-rsvp.handler';
import { GetPublicInviteController } from './http/controllers/get-public-invite.controller';
import { SubmitPublicRsvpController } from './http/controllers/submit-public-rsvp.controller';

@Module({
    imports: [
        CqrsModule,
        TypeOrmModule.forFeature([InvitationGroupEntity, GuestEntity, RsvpEntity]),
        EventActivityModule,
    ],
    controllers: [GetPublicInviteController, SubmitPublicRsvpController],
    providers: [GetPublicInviteHandler, SubmitPublicRsvpHandler],
})
export class PublicModule {}
