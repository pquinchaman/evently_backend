import {
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { CommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, EntityManager, Repository } from 'typeorm';
import { CreateEntityHandler } from '../../../shared/cqrs/commands/handlers/create-entity.handler';
import { GuestEntity } from '../../../domain/entities/guest.entity';
import { InvitationGroupEntity } from '../../../domain/entities/invitation-group.entity';
import { GuestAgeGroup } from '../../../domain/enums/guest-age-group.enum';
import { AddGuestCommand, AddGuestCommandPayload } from './add-guest.command';

@Injectable()
@CommandHandler(AddGuestCommand)
export class AddGuestHandler extends CreateEntityHandler<
    GuestEntity,
    AddGuestCommandPayload,
    AddGuestCommand
> {
    constructor(
        @InjectRepository(GuestEntity)
        repository: Repository<GuestEntity>,
        @InjectRepository(InvitationGroupEntity)
        private readonly invitationGroupRepository: Repository<InvitationGroupEntity>,
    ) {
        super(repository);
    }

    protected async ensureCanCreate(
        payload: AddGuestCommandPayload,
        entityManager?: EntityManager,
    ): Promise<void> {
        const repo = entityManager
            ? entityManager.getRepository(InvitationGroupEntity)
            : this.invitationGroupRepository;

        const group = await repo.findOne({
            where: { id: payload.groupId, archivedAt: null },
            relations: { event: true },
        });

        if (!group) {
            throw new NotFoundException(
                `Invitation group with id ${payload.groupId} not found`,
            );
        }

        if (group.event.ownerId !== payload.ownerId) {
            throw new ForbiddenException(
                'You can only add guests to invitation groups of your own events',
            );
        }
    }

    protected async mapToEntityData(
        payload: AddGuestCommandPayload,
    ): Promise<DeepPartial<GuestEntity>> {
        return {
            invitationGroupId: payload.groupId,
            fullName: payload.fullName,
            ageGroup: payload.ageGroup ?? GuestAgeGroup.ADULT,
            isGroupContact: false,
            email: payload.email ?? null,
            phone: payload.phone ?? null,
        };
    }
}
