import { Injectable } from '@nestjs/common';
import { CommandBus, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ArchiveEventCommand } from '../archive-event/archive-event.command';
import { BulkArchiveEventsCommand } from './bulk-archive-events.command';

interface BulkResult {
    processed: number;
    skipped: number;
}

@Injectable()
@CommandHandler(BulkArchiveEventsCommand)
export class BulkArchiveEventsHandler implements ICommandHandler<BulkArchiveEventsCommand, BulkResult> {
    constructor(private readonly commandBus: CommandBus) {}

    async execute(command: BulkArchiveEventsCommand): Promise<BulkResult> {
        const { ids, workspaceId, actorUserId, actorLabel } = command.payload;
        let processed = 0;
        let skipped = 0;

        for (const id of ids) {
            try {
                await this.commandBus.execute(
                    new ArchiveEventCommand({ id, workspaceId, actorUserId, actorLabel }),
                );
                processed++;
            } catch {
                skipped++;
            }
        }

        return { processed, skipped };
    }
}
