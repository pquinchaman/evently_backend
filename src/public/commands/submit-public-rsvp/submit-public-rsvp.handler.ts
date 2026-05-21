import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InvitationGroupEntity } from '../../../domain/entities/invitation-group.entity';
import { GuestEntity } from '../../../domain/entities/guest.entity';
import { RsvpEntity } from '../../../domain/entities/rsvp.entity';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { RsvpStatus } from '../../../domain/enums/rsvp-status.enum';
import { SubmitPublicRsvpCommand } from './submit-public-rsvp.command';
import { GetPublicInviteHandler } from '../../queries/get-public-invite/get-public-invite.handler';
import { PublicInviteResponse } from '../../http/responses/public-invite.response';

@Injectable()
@CommandHandler(SubmitPublicRsvpCommand)
export class SubmitPublicRsvpHandler
    implements ICommandHandler<SubmitPublicRsvpCommand, PublicInviteResponse>
{
    constructor(
        @InjectRepository(InvitationGroupEntity)
        private readonly groupRepository: Repository<InvitationGroupEntity>,
        @InjectRepository(RsvpEntity)
        private readonly rsvpRepository: Repository<RsvpEntity>,
        @InjectRepository(GuestEntity)
        private readonly guestRepository: Repository<GuestEntity>,
        private readonly getPublicInviteHandler: GetPublicInviteHandler,
    ) {}

    async execute(command: SubmitPublicRsvpCommand): Promise<PublicInviteResponse> {
        const { invitationCode, status, confirmedOpenCompanionCount, guestAttendance } = command.payload;

        const group = await this.groupRepository
            .createQueryBuilder('grp')
            .leftJoinAndSelect('grp.event', 'event')
            .leftJoinAndSelect('grp.guests', 'guest', 'guest.removed_at IS NULL')
            .leftJoinAndSelect('grp.rsvp', 'rsvp')
            .where('grp.invitation_code = :invitationCode', { invitationCode })
            .andWhere('grp.archived_at IS NULL')
            .orderBy('guest.created_at', 'ASC')
            .getOne();

        if (!group || group.event.status !== EventStatus.PUBLISHED || !group.event.rsvpEnabled) {
            throw new NotFoundException('Invitation not found');
        }

        if (status === RsvpStatus.CONFIRMED) {
            if (confirmedOpenCompanionCount > group.openCompanionCapacity) {
                throw new BadRequestException(
                    `confirmedOpenCompanionCount cannot exceed openCompanionCapacity (${group.openCompanionCapacity})`,
                );
            }

            const groupGuestIds = new Set(group.guests.map((g) => g.id));
            const invalidIds = guestAttendance.filter((ga) => !groupGuestIds.has(ga.guestId));
            if (invalidIds.length > 0) {
                throw new BadRequestException('One or more guestIds do not belong to this invitation group');
            }
        }

        const isConfirming = status === RsvpStatus.CONFIRMED;

        if (isConfirming) {
            const attendanceMap = new Map(guestAttendance.map((ga) => [ga.guestId, ga.willAttend]));
            for (const guest of group.guests) {
                if (attendanceMap.has(guest.id)) {
                    guest.willAttend = attendanceMap.get(guest.id)!;
                    await this.guestRepository.save(guest);
                }
            }
        } else {
            for (const guest of group.guests) {
                guest.willAttend = false;
                await this.guestRepository.save(guest);
            }
        }

        const confirmedGuestCount = isConfirming
            ? guestAttendance.filter((ga) => ga.willAttend).length
            : 0;

        const rsvp = group.rsvp ?? this.rsvpRepository.create({ invitationGroupId: group.id });
        rsvp.status = status;
        rsvp.confirmedGuestCount = confirmedGuestCount;
        rsvp.confirmedOpenCompanionCount = isConfirming ? confirmedOpenCompanionCount : 0;
        rsvp.confirmedAt = new Date();
        await this.rsvpRepository.save(rsvp);

        group.rsvp = rsvp;
        return this.getPublicInviteHandler.toResponse(group);
    }
}
