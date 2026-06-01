import { Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { randomBytes } from 'crypto';
import { EventEntity } from '../../../domain/entities/event.entity';
import { ClientPortalTokenEntity } from '../../../domain/entities/client-portal-token.entity';
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';
import { GenerateClientPortalTokenCommand } from './generate-client-portal-token.command';

export interface GenerateClientPortalTokenResult {
    token: string;
    url: string;
}

@Injectable()
@CommandHandler(GenerateClientPortalTokenCommand)
export class GenerateClientPortalTokenHandler
    implements ICommandHandler<GenerateClientPortalTokenCommand, GenerateClientPortalTokenResult>
{
    constructor(
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
        @InjectRepository(ClientPortalTokenEntity)
        private readonly tokenRepository: Repository<ClientPortalTokenEntity>,
        private readonly eventAccess: EventAccessService,
    ) {}

    async execute(
        command: GenerateClientPortalTokenCommand,
    ): Promise<GenerateClientPortalTokenResult> {
        const { eventId, actorUserId } = command.payload;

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
        });

        return { token, url: `/p/event/${token}` };
    }
}
