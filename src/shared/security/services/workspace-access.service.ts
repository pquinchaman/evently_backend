import { ForbiddenException, Injectable } from '@nestjs/common';
import { WorkspaceAction } from '../enums/workspace-action.enum';

@Injectable()
export class WorkspaceAccessService {
    /**
     * Fase 0 (B2C): verifica que el usuario sea el owner del workspace.
     * Fase 2+ (B2B): extender con workspace_members y roles.
     */
    assertOwnership(userId: string, workspaceOwnerId: string, action: WorkspaceAction): void {
        if (userId !== workspaceOwnerId) {
            throw new ForbiddenException(
                `No tienes permiso para realizar la acción '${action}' sobre este workspace`,
            );
        }
    }
}
