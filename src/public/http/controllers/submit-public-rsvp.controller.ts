import { Body, Controller, HttpCode, HttpStatus, Param, Post } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { SuccessMessage } from '../../../shared/http';
import { SubmitPublicRsvpCommand } from '../../commands/submit-public-rsvp/submit-public-rsvp.command';
import { SubmitPublicRsvpRequestDto } from '../requests/submit-public-rsvp.request.dto';
import { GetPublicInviteResult } from '../../queries/get-public-invite/get-public-invite.result';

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
                confirmedOpenCompanionCount: dto.confirmedOpenCompanionCount,
                guestAttendance: dto.guestAttendance,
            }),
        );
    }
}
