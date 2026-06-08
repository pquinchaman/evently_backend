import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';
import { DeleteEventCommand } from './delete-event.command';

@Injectable()
@CommandHandler(DeleteEventCommand)
export class DeleteEventHandler implements ICommandHandler<DeleteEventCommand, void> {
    constructor(
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
        private readonly eventAccess: EventAccessService,
    ) {}

    async execute(command: DeleteEventCommand): Promise<void> {
        const { id, workspaceId, actorUserId } = command.payload;

        const event = await this.eventRepository.findOne({
            where: { id },
            select: { id: true, status: true, workspaceId: true },
        });

        if (!event) {
            throw new NotFoundException(`Evento con id "${id}" no encontrado`);
        }

        await this.eventAccess.authorize({ userId: actorUserId, event, action: EventAction.DELETE, activeWorkspaceId: workspaceId });

        if (event.status !== EventStatus.DRAFT) {
            throw new BadRequestException(
                `Solo los eventos en borrador pueden eliminarse. Estado actual: ${event.status}.`,
            );
        }

        await this.eventRepository.delete(id);
    }
}
