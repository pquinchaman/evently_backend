import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventStatus } from '../../../domain/enums/event-status.enum';
import { PublishEventCommand } from './publish-event.command';

@Injectable()
@CommandHandler(PublishEventCommand)
export class PublishEventHandler implements ICommandHandler<PublishEventCommand> {
    constructor(
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
    ) {}

    async execute(command: PublishEventCommand): Promise<EventEntity> {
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
            throw new ForbiddenException('You can only publish your own events');
        }

        // Validar transición de estado
        if (event.status !== EventStatus.DRAFT) {
            throw new BadRequestException(
                `Cannot publish event in ${event.status} status. Only draft events can be published.`,
            );
        }

        // Actualizar estado
        event.status = EventStatus.PUBLISHED;
        
        return repository.save(event);
    }
}
