import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { CommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DeepPartial, EntityManager } from 'typeorm';
import { UpdateEntityHandler } from '../../../shared/cqrs/commands/handlers/update-entity.handler';
import { ChangePasswordCommand, ChangePasswordCommandPayload } from './change-password.command';
import { UserEntity } from '../../../domain/entities/user.entity';
import { PasswordHasherService } from '../../services/password-hasher.service';
import { resolveRepository } from '../../../shared/utils/repository.utils';
interface ChangePasswordUpdateContext {
    newPasswordHash: string;
}

@Injectable()
@CommandHandler(ChangePasswordCommand)
export class ChangePasswordHandler
    extends UpdateEntityHandler<
        UserEntity,
        ChangePasswordCommandPayload,
        ChangePasswordCommand,
        ChangePasswordUpdateContext
    >
{
    constructor(
        @InjectRepository(UserEntity)
        protected readonly repository: Repository<UserEntity>,
        private readonly passwordHasher: PasswordHasherService,
    ) {
        super(repository);
    }

    protected async findEntity(
        payload: ChangePasswordCommandPayload,
        entityManager?: EntityManager,
    ): Promise<UserEntity> {
        const repository = resolveRepository(this.repository, entityManager);
        const user = await repository
            .createQueryBuilder('user')
            .addSelect('user.passwordHash')
            .where('user.id = :userId', { userId: payload.userId })
            .getOne();

        if (!user) {
            throw new UnauthorizedException('Usuario no encontrado');
        }

        return user;
    }

    async beforeUpdate(
        existingEntity: UserEntity,
        payload: ChangePasswordCommandPayload,
        _entityManager?: EntityManager,
    ): Promise<void> {
        const isCurrentValid = await this.passwordHasher.compare(
            payload.currentPassword,
            existingEntity.passwordHash,
        );

        if (!isCurrentValid) {
            throw new BadRequestException('La contraseña actual es incorrecta');
        }

        const isSamePassword = await this.passwordHasher.compare(
            payload.newPassword,
            existingEntity.passwordHash,
        );

        if (isSamePassword) {
            throw new BadRequestException('La nueva contraseña debe ser diferente a la actual');
        }
    }

    protected async resolveUpdateContext(
        _existingEntity: UserEntity,
        payload: ChangePasswordCommandPayload,
    ): Promise<ChangePasswordUpdateContext> {
        return {
            newPasswordHash: await this.passwordHasher.hash(payload.newPassword),
        };
    }

    protected async buildEntityData(
        _existingEntity: UserEntity,
        _payload: ChangePasswordCommandPayload,
        context: ChangePasswordUpdateContext,
    ): Promise<DeepPartial<UserEntity>> {
        return { passwordHash: context.newPasswordHash };
    }

}
