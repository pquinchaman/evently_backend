import { Body, Controller, HttpCode, HttpStatus, Param, Post, UseGuards } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { SuccessMessage } from '../../../shared/http';
import { SubmitPublicRsvpCommand } from '../../commands/submit-public-rsvp/submit-public-rsvp.command';
import { SubmitPublicRsvpRequestDto } from '../requests/submit-public-rsvp.request.dto';
import { GetPublicInviteResult } from '../../queries/get-public-invite/get-public-invite.result';

@UseGuards(ThrottlerGuard)
@Throttle({ default: { ttl: 60_000, limit: 10 } })
@Controller('public/invite')
export class SubmitPublicRsvpController {
    constructor(private readonly commandBus: CommandBus) {}

    @Post(':invitationCode/rsvp')
    @HttpCode(HttpStatus.OK)
    @SuccessMessage('RSVP submitted successfully')
    async submit(
        @Param('invitationCode') invitationCode: string,
        @Body() dto: SubmitPublicRsvpRequestDto,
    ): Promise<GetPublicInviteResult> {
        return this.commandBus.execute(
            new SubmitPublicRsvpCommand({
                invitationCode,
                status: dto.status,
                confirmedCompanions: dto.confirmedCompanions,
                guestAttendance: dto.guestAttendance,
            }),
        );
    }
}
