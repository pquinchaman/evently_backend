import { Injectable } from '@nestjs/common';
import { CommandBus, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DeleteEventCommand } from '../delete-event/delete-event.command';
import { BulkDeleteEventsCommand } from './bulk-delete-events.command';

interface BulkResult {
    processed: number;
    skipped: number;
}

@Injectable()
@CommandHandler(BulkDeleteEventsCommand)
export class BulkDeleteEventsHandler implements ICommandHandler<BulkDeleteEventsCommand, BulkResult> {
    constructor(private readonly commandBus: CommandBus) {}

    async execute(command: BulkDeleteEventsCommand): Promise<BulkResult> {
        const { ids, workspaceId, actorUserId } = command.payload;
        let processed = 0;
        let skipped = 0;

        for (const id of ids) {
            try {
                await this.commandBus.execute(
                    new DeleteEventCommand({ id, workspaceId, actorUserId }),
                );
                processed++;
            } catch {
                skipped++;
            }
        }

        return { processed, skipped };
    }
}
