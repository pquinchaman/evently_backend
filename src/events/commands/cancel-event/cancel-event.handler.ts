import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { CancelEventCommand } from './cancel-event.command';

@Injectable()
@CommandHandler(CancelEventCommand)
export class CancelEventHandler implements ICommandHandler<CancelEventCommand> {
    constructor(
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
    ) {}

    async execute(command: CancelEventCommand): Promise<EventEntity> {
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
            throw new ForbiddenException('You can only cancel your own events');
        }

        // Validar transición de estado
        if (event.status !== EventStatus.PUBLISHED) {
            throw new BadRequestException(
                `Cannot cancel event in ${event.status} status. Only published events can be cancelled.`,
            );
        }

        // Actualizar estado
        event.status = EventStatus.CANCELLED;
        
        return repository.save(event);
    }
}
