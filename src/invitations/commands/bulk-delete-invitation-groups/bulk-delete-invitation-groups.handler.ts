import { Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { EventEntity } from '../../../domain/entities/event.entity';
import { InvitationGroupEntity } from '../../../domain/entities/invitation-group.entity';
import { EventAccessService } from '../../../shared/security/services/event-access.service';
import { EventAction } from '../../../shared/security/enums/event-action.enum';
import { BulkDeleteInvitationGroupsCommand } from './bulk-delete-invitation-groups.command';

interface BulkResult {
    processed: number;
    skipped: number;
}

@Injectable()
@CommandHandler(BulkDeleteInvitationGroupsCommand)
export class BulkDeleteInvitationGroupsHandler
    implements ICommandHandler<BulkDeleteInvitationGroupsCommand, BulkResult>
{
    constructor(
        @InjectRepository(InvitationGroupEntity)
        private readonly groupRepository: Repository<InvitationGroupEntity>,
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
        private readonly eventAccessService: EventAccessService,
    ) {}

    async execute(command: BulkDeleteInvitationGroupsCommand): Promise<BulkResult> {
        const { eventId, ids, workspaceId, actorUserId } = command.payload;

        const event = await this.eventRepository.findOne({
            where: { id: eventId },
            select: { id: true, workspaceId: true },
        });

        if (!event) throw new NotFoundException(`Evento con id "${eventId}" no encontrado`);

        await this.eventAccessService.authorize({
            userId: actorUserId,
            event,
            action: EventAction.MANAGE_GUESTS,
            activeWorkspaceId: workspaceId,
        });

        // Scoped to the event to prevent cross-event manipulation
        const result = await this.groupRepository.delete({ id: In(ids), eventId });

        const processed = result.affected ?? 0;
        const skipped = ids.length - processed;

        return { processed, skipped };
    }
}
