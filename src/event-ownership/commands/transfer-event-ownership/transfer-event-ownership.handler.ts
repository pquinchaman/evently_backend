import {
    BadRequestException,
    Injectable,
    NotFoundException,
    UnprocessableEntityException,
} from '@nestjs/common';
import { CommandHandler, EventBus } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository } from 'typeorm';
import { UpdateEntityHandler } from '../../../shared/cqrs';
import { EventEntity } from '../../../domain/entities/event.entity';
import { UserEntity } from '../../../domain/entities/user.entity';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { WorkspaceType } from '../../../domain/enums/workspace-type.enum';
import { OwnershipTransferredDomainEvent } from '../../../domain/events/ownership-transferred.domain-event';
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';
import {
    TransferEventOwnershipCommand,
    TransferEventOwnershipCommandPayload,
} from './transfer-event-ownership.command';

interface TransferContext {
    newOwner: UserEntity;
    newOwnerWorkspace: WorkspaceEntity;
}

@Injectable()
@CommandHandler(TransferEventOwnershipCommand)
export class TransferEventOwnershipHandler extends UpdateEntityHandler<
    EventEntity,
    TransferEventOwnershipCommandPayload,
    TransferEventOwnershipCommand,
    TransferContext
> {
    constructor(
        @InjectRepository(EventEntity)
        repository: Repository<EventEntity>,
        @InjectRepository(UserEntity)
        private readonly userRepository: Repository<UserEntity>,
        @InjectRepository(WorkspaceEntity)
        private readonly workspaceRepository: Repository<WorkspaceEntity>,
        private readonly eventAccess: EventAccessService,
        private readonly eventBus: EventBus,
    ) {
        super(repository);
    }

    protected async findEntity(payload: TransferEventOwnershipCommandPayload): Promise<EventEntity> {
        const event = await this.repository.findOne({
            where: { id: payload.eventId },
            select: { id: true, title: true, workspaceId: true, status: true },
        });

        if (!event) {
            throw new NotFoundException(`Evento con id "${payload.eventId}" no encontrado`);
        }

        return event;
    }

    protected override async beforeUpdate(
        event: EventEntity,
        payload: TransferEventOwnershipCommandPayload,
    ): Promise<void> {
        if (event.status === EventStatus.ARCHIVED) {
            throw new UnprocessableEntityException({
                code: 'EVENT_ARCHIVED',
                message: 'No se puede transferir la propiedad de un evento archivado.',
            });
        }

        await this.eventAccess.authorize({ userId: payload.actorUserId, event, action: EventAction.TRANSFER_OWNERSHIP });

    }

    protected override async resolveUpdateContext(
        _event: EventEntity,
        payload: TransferEventOwnershipCommandPayload,
    ): Promise<TransferContext> {
        const newOwner = await this.userRepository.findOne({
            where: { email: payload.recipientEmail },
            select: { id: true, email: true, fullName: true },
        });

        if (!newOwner) {
            throw new NotFoundException(`No existe un usuario registrado con el email "${payload.recipientEmail}"`);
        }

        if (newOwner.id === payload.actorUserId) {
            throw new BadRequestException('El nuevo dueño debe ser un usuario distinto al actual.');
        }

        const newOwnerWorkspace = await this.workspaceRepository.findOne({
            where: { ownerId: newOwner.id, type: WorkspaceType.PERSONAL },
            select: { id: true },
        });

        if (!newOwnerWorkspace) {
            throw new UnprocessableEntityException({
                code: 'NEW_OWNER_HAS_NO_WORKSPACE',
                message: 'El usuario destino no tiene un workspace personal.',
            });
        }

        return { newOwner, newOwnerWorkspace };
    }

    protected async buildEntityData(
        _event: EventEntity,
        _payload: TransferEventOwnershipCommandPayload,
        context: TransferContext,
    ): Promise<DeepPartial<EventEntity>> {
        return { workspaceId: context.newOwnerWorkspace.id };
    }

    protected override async afterUpdate(
        before: EventEntity,
        _saved: EventEntity,
        payload: TransferEventOwnershipCommandPayload,
        context: TransferContext,
    ): Promise<void> {
        this.eventBus.publish(
            new OwnershipTransferredDomainEvent(
                payload.eventId,
                before.title,
                context.newOwner.id,
                context.newOwner.email,
                context.newOwner.fullName,
            ),
        );
    }
}
