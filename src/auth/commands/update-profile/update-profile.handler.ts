import { Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial, EntityManager } from 'typeorm';
import { UpdateEntityHandler } from '../../../shared/cqrs/commands/handlers/update-entity.handler';
import { UpdateProfileCommand, UpdateProfileCommandPayload } from './update-profile.command';
import { UserEntity } from '../../../domain/entities/user.entity';
import { resolveRepository } from '../../../shared/utils/repository.utils';

@Injectable()
@CommandHandler(UpdateProfileCommand)
export class UpdateProfileHandler extends UpdateEntityHandler<
    UserEntity,
    UpdateProfileCommandPayload,
    UpdateProfileCommand
> {
    constructor(
        @InjectRepository(UserEntity)
        protected readonly repository: Repository<UserEntity>,
    ) {
        super(repository);
    }

    protected async findEntity(
        payload: UpdateProfileCommandPayload,
        entityManager?: EntityManager,
    ): Promise<UserEntity> {
        const repository = resolveRepository(this.repository, entityManager);
        const user = await repository.findOne({ where: { id: payload.userId } });

        if (!user) {
            throw new NotFoundException('Usuario no encontrado');
        }

        return user;
    }

    protected async buildEntityData(
        _existingEntity: UserEntity,
        payload: UpdateProfileCommandPayload,
    ): Promise<DeepPartial<UserEntity>> {
        return {
            firstName: payload.firstName,
            lastName: payload.lastName,
            fullName: `${payload.firstName} ${payload.lastName}`,
        };
    }
}
