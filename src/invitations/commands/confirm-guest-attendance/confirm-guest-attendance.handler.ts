import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, EntityManager, IsNull, Repository } from 'typeorm';
import { UpdateEntityHandler } from '../../../shared/cqrs/commands/handlers/update-entity.handler';
import { GuestEntity } from '../../../domain/entities/guest.entity';
import {
    ConfirmGuestAttendanceCommand,
    ConfirmGuestAttendanceCommandPayload,
} from './confirm-guest-attendance.command';

@Injectable()
@CommandHandler(ConfirmGuestAttendanceCommand)
export class ConfirmGuestAttendanceHandler extends UpdateEntityHandler<
    GuestEntity,
    ConfirmGuestAttendanceCommandPayload,
    ConfirmGuestAttendanceCommand
> {
    constructor(
        @InjectRepository(GuestEntity)
        protected readonly repository: Repository<GuestEntity>,
    ) {
        super(repository);
    }

    protected async findEntity(
        payload: ConfirmGuestAttendanceCommandPayload,
        entityManager?: EntityManager,
    ): Promise<GuestEntity> {
        const repository = this.getRepository(entityManager);
        const guest = await repository.findOne({
            where: { id: payload.guestId, removedAt: IsNull() },
            relations: { invitationGroup: { event: true } },
        });

        if (!guest) {
            throw new NotFoundException(`Guest with id ${payload.guestId} not found`);
        }

        return guest;
    }

    protected async ensureCanUpdate(
        existingEntity: GuestEntity,
        payload: ConfirmGuestAttendanceCommandPayload,
    ): Promise<void> {
        if (existingEntity.invitationGroup.event.ownerId !== payload.ownerId) {
            throw new ForbiddenException('You can only update guests of your own events');
        }
    }

    protected async mapToEntityData(
        _existingEntity: GuestEntity,
        payload: ConfirmGuestAttendanceCommandPayload,
    ): Promise<DeepPartial<GuestEntity>> {
        return { willAttend: payload.willAttend };
    }
}
