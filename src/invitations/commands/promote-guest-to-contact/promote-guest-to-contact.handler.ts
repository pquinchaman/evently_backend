import {
    BadRequestException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource, IsNull } from 'typeorm';
import { GuestEntity } from '../../../domain/entities/guest.entity';
import {
    PromoteGuestToContactCommand,
    PromoteGuestToContactCommandPayload,
} from './promote-guest-to-contact.command';

@Injectable()
@CommandHandler(PromoteGuestToContactCommand)
export class PromoteGuestToContactHandler
    implements ICommandHandler<PromoteGuestToContactCommand, GuestEntity>
{
    constructor(private readonly dataSource: DataSource) {}

    async execute(command: PromoteGuestToContactCommand): Promise<GuestEntity> {
        const { payload } = command;

        return this.dataSource.transaction(async (manager) => {
            const guestRepo = manager.getRepository(GuestEntity);

            const guest = await guestRepo.findOne({
                where: { id: payload.guestId, removedAt: IsNull() },
                relations: { invitationGroup: { event: true } },
            });

            if (!guest) {
                throw new NotFoundException(
                    `Guest with id ${payload.guestId} not found`,
                );
            }

            if (guest.invitationGroup.event.ownerId !== payload.ownerId) {
                throw new ForbiddenException(
                    'You can only update guests of your own events',
                );
            }

            if (guest.isGroupContact) {
                return guest;
            }

            if (!guest.email && !guest.phone) {
                throw new BadRequestException(
                    'The guest must have at least one contact method (email or phone) to become the group contact',
                );
            }

            await guestRepo.update(
                { invitationGroupId: guest.invitationGroupId, isGroupContact: true },
                { isGroupContact: false },
            );

            guest.isGroupContact = true;
            return guestRepo.save(guest);
        });
    }
}
