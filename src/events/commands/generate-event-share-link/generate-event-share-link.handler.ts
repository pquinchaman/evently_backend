import { Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { randomBytes } from 'crypto';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventShareLinkEntity } from '../../../domain/entities/event-share-link.entity';
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';
import { GenerateEventShareLinkCommand } from './generate-event-share-link.command';

export interface GenerateEventShareLinkResult {
    token: string;
    url: string;
}

@Injectable()
@CommandHandler(GenerateEventShareLinkCommand)
export class GenerateEventShareLinkHandler
    implements ICommandHandler<GenerateEventShareLinkCommand, GenerateEventShareLinkResult>
{
    constructor(
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
        @InjectRepository(EventShareLinkEntity)
        private readonly tokenRepository: Repository<EventShareLinkEntity>,
        private readonly eventAccess: EventAccessService,
    ) {}

    async execute(
        command: GenerateEventShareLinkCommand,
    ): Promise<GenerateEventShareLinkResult> {
        const { eventId, actorUserId, organizerMessage } = command.payload;

        const event = await this.eventRepository.findOne({
            where: { id: eventId },
            select: { id: true, workspaceId: true },
        });

        if (!event) {
            throw new NotFoundException(`Evento con id "${eventId}" no encontrado`);
        }

        await this.eventAccess.authorize({ userId: actorUserId, event, action: EventAction.SHARE_EVENT });

        await this.tokenRepository.update(
            { eventId, revokedAt: IsNull() },
            { revokedAt: new Date() },
        );

        const token = randomBytes(32).toString('hex');

        await this.tokenRepository.insert({
            eventId,
            createdById: actorUserId,
            token,
            organizerMessage: organizerMessage ?? null,
        });

        return { token, url: `/p/event/${token}` };
    }
}
