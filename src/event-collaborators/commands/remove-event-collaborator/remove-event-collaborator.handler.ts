import { Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventCollaboratorEntity } from '../../../domain/entities/event-collaborator.entity';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';
import { RemoveEventCollaboratorCommand } from './remove-event-collaborator.command';

@Injectable()
@CommandHandler(RemoveEventCollaboratorCommand)
export class RemoveEventCollaboratorHandler implements ICommandHandler<RemoveEventCollaboratorCommand, void> {
    constructor(
        @InjectRepository(EventCollaboratorEntity)
        private readonly collaboratorRepository: Repository<EventCollaboratorEntity>,
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
        private readonly eventAccess: EventAccessService,
    ) {}

    async execute(command: RemoveEventCollaboratorCommand): Promise<void> {
        const { collaboratorId, actorUserId } = command.payload;

        const collaborator = await this.collaboratorRepository.findOne({
            where: { id: collaboratorId },
            select: { id: true, eventId: true, userId: true },
        });

        if (!collaborator) {
            throw new NotFoundException(`Colaborador con id "${collaboratorId}" no encontrado`);
        }

        const event = await this.eventRepository.findOne({
            where: { id: collaborator.eventId },
            select: { id: true, workspaceId: true },
        });

        if (!event) {
            throw new NotFoundException(`Evento con id "${collaborator.eventId}" no encontrado`);
        }

        await this.eventAccess.authorize({ userId: actorUserId, event, action: EventAction.INVITE_COLLABORATOR });

        await this.collaboratorRepository.softDelete(collaboratorId);
    }
}
