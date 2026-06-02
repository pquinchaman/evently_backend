import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { EventEntity } from '../../../domain/entities/event.entity';
import { WorkspaceType } from '../../../domain/enums/workspace-type.enum';
import { WorkspaceAccessService } from '../../../shared/security/services/workspace-access.service';
import { WorkspaceAction } from '../../../shared/security/enums/workspace-action.enum';
import { DeleteWorkspaceCommand } from './delete-workspace.command';

@Injectable()
@CommandHandler(DeleteWorkspaceCommand)
export class DeleteWorkspaceHandler implements ICommandHandler<DeleteWorkspaceCommand> {
    constructor(
        @InjectRepository(WorkspaceEntity)
        private readonly workspaceRepository: Repository<WorkspaceEntity>,
        @InjectRepository(EventEntity)
        private readonly eventRepository: Repository<EventEntity>,
        private readonly workspaceAccess: WorkspaceAccessService,
    ) {}

    async execute(command: DeleteWorkspaceCommand): Promise<void> {
        const { workspaceId, actorId } = command.payload;

        const workspace = await this.workspaceRepository.findOne({ where: { id: workspaceId } });
        if (!workspace) {
            throw new NotFoundException('Workspace no encontrado');
        }

        if (workspace.type === WorkspaceType.PERSONAL) {
            throw new BadRequestException('El workspace personal no puede eliminarse');
        }

        await this.workspaceAccess.authorize({
            userId: actorId,
            workspace,
            action: WorkspaceAction.DELETE,
        });

        const personalWorkspace = await this.workspaceRepository.findOne({
            where: { ownerId: actorId, type: WorkspaceType.PERSONAL },
        });

        if (!personalWorkspace) {
            throw new NotFoundException('No se encontró el workspace personal del owner');
        }

        // Reasignar eventos al workspace personal antes de eliminar (evita cascade delete)
        await this.eventRepository.update(
            { workspaceId },
            { workspaceId: personalWorkspace.id },
        );

        await this.workspaceRepository.delete(workspaceId);
    }
}
