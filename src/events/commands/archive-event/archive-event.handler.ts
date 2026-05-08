import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { ArchiveEventCommand } from './archive-event.command';

@Injectable()
@CommandHandler(ArchiveEventCommand)
export class ArchiveEventHandler implements ICommandHandler<ArchiveEventCommand> {
    constructor(
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
    ) {}

    async execute(command: ArchiveEventCommand): Promise<EventEntity> {
        const { payload, entityManager } = command;
        const repository = entityManager
            ? entityManager.getRepository(EventEntity)
            : this.eventRepository;

        // Buscar el evento
        const event = await repository.findOne({
            where: { id: payload.id },
        });

        if (!event) {
            throw new NotFoundException(`Event with id ${payload.id} not found`);
        }

        // Validar propiedad
        if (event.ownerId !== payload.ownerId) {
            throw new ForbiddenException('You can only archive your own events');
        }

        // Validar transición de estado
        const allowedStatuses = [EventStatus.DRAFT, EventStatus.PUBLISHED, EventStatus.CANCELLED];
        if (!allowedStatuses.includes(event.status)) {
            throw new BadRequestException(
                `Cannot archive event in ${event.status} status. Only draft, published, or cancelled events can be archived.`,
            );
        }

        // Actualizar estado
        event.status = EventStatus.ARCHIVED;
        
        return repository.save(event);
    }
}
