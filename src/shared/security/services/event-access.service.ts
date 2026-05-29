import { ForbiddenException, Injectable } from '@nestjs/common';
import { EventAction } from '../enums/event-action.enum';

@Injectable()
export class EventAccessService {
    /**
     * Fase 0 (B2C): verifica que el workspaceId del usuario coincida con el del evento.
     * El workspaceId del usuario viene del JWT; el del evento viene de la entidad ya cargada.
     * Fase 1+ (B2B): extender con workspace_members y event_collaborators.
     */
    assertOwnership(userWorkspaceId: string, eventWorkspaceId: string, action: EventAction): void {
        if (userWorkspaceId !== eventWorkspaceId) {
            throw new ForbiddenException(
                `No tienes permiso para realizar la acción '${action}' sobre este evento`,
            );
        }
    }
}
