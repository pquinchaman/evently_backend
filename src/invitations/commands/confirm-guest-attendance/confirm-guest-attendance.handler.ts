import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { GuestEntity } from '../../../domain/entities/guest.entity';
import { ConfirmGuestAttendanceCommand } from './confirm-guest-attendance.command';

@Injectable()
@CommandHandler(ConfirmGuestAttendanceCommand)
export class ConfirmGuestAttendanceHandler
    implements ICommandHandler<ConfirmGuestAttendanceCommand, GuestEntity>
{
    constructor(
        @InjectRepository(GuestEntity)
        private readonly guestRepository: Repository<GuestEntity>,
    ) {}

    async execute(command: ConfirmGuestAttendanceCommand): Promise<GuestEntity> {
        const { guestId, ownerId, willAttend } = command.payload;

        const guest = await this.guestRepository.findOne({
            where: { id: guestId, removedAt: IsNull() },
            relations: { invitationGroup: { event: true } },
        });

        if (!guest) {
            throw new NotFoundException(`Guest with id ${guestId} not found`);
        }

        if (guest.invitationGroup.event.ownerId !== ownerId) {
            throw new ForbiddenException('You can only update guests of your own events');
        }

        guest.willAttend = willAttend;
        return this.guestRepository.save(guest);
    }
}
