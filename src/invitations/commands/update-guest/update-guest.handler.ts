import {
    BadRequestException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { CommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository, DeepPartial, EntityManager } from 'typeorm';
import { UpdateEntityHandler } from '../../../shared/cqrs/commands/handlers/update-entity.handler';
import { GuestEntity } from '../../../domain/entities/guest.entity';
import { UpdateGuestCommand, UpdateGuestCommandPayload } from './update-guest.command';

@Injectable()
@CommandHandler(UpdateGuestCommand)
export class UpdateGuestHandler extends UpdateEntityHandler<
    GuestEntity,
    UpdateGuestCommandPayload,
    UpdateGuestCommand
> {
    constructor(
        @InjectRepository(GuestEntity)
        protected readonly repository: Repository<GuestEntity>,
    ) {
        super(repository);
    }

    protected async findEntity(
        payload: UpdateGuestCommandPayload,
        entityManager?: EntityManager,
    ): Promise<GuestEntity> {
        const repository = this.getRepository(entityManager);
        const guest = await repository.findOne({
            where: { id: payload.id, removedAt: IsNull() },
            relations: { invitationGroup: { event: true } },
        });

        if (!guest) {
            throw new NotFoundException(`Guest with id ${payload.id} not found`);
        }

        return guest;
    }

    protected async ensureCanUpdate(
        existingEntity: GuestEntity,
        payload: UpdateGuestCommandPayload,
    ): Promise<void> {
        if (existingEntity.invitationGroup.event.ownerId !== payload.ownerId) {
            throw new ForbiddenException(
                'You can only update guests of your own events',
            );
        }

        if (existingEntity.isGroupContact) {
            const resultEmail = payload.email !== undefined ? payload.email : existingEntity.email;
            const resultPhone = payload.phone !== undefined ? payload.phone : existingEntity.phone;

            if (!resultEmail && !resultPhone) {
                throw new BadRequestException(
                    'The group contact must have at least one contact method: email or phone',
                );
            }
        }
    }

    protected async mapToEntityData(
        _existingEntity: GuestEntity,
        payload: UpdateGuestCommandPayload,
    ): Promise<DeepPartial<GuestEntity>> {
        const updateData: DeepPartial<GuestEntity> = {};

        if (payload.fullName !== undefined) {
            updateData.fullName = payload.fullName;
        }

        if (payload.ageGroup !== undefined) {
            updateData.ageGroup = payload.ageGroup;
        }

        if (payload.email !== undefined) {
            updateData.email = payload.email;
        }

        if (payload.phone !== undefined) {
            updateData.phone = payload.phone;
        }

        return updateData;
    }
}
