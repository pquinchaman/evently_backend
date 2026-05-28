import { Repository, DeepPartial } from 'typeorm';
import { Seeder } from '../config/seeder';
import { WorkspaceInvitationEntity } from '../../../domain/entities/workspace-invitation.entity';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';
import { WorkspaceInvitationStatus } from '../../../domain/enums/workspace-invitation-status.enum';
import { USER_ANA_ID, USER_CARLOS_ID } from './user.seeder';
import { WS_EVENTOS_ELITE } from './workspace.seeder';

// Carlos invitado por Ana al workspace del equipo
export const INV_CARLOS_EVENTOS_ELITE = 'cc0e8400-e29b-41d4-a716-446655440001';

export class WorkspaceInvitationSeeder extends Seeder<WorkspaceInvitationEntity> {
    protected entity = WorkspaceInvitationEntity;

    protected async build(): Promise<DeepPartial<WorkspaceInvitationEntity>[]> {
        const environment = process.env.NODE_ENV || 'local';

        if (environment !== 'local' && environment !== 'development') {
            return [];
        }

        return [
            {
                id: INV_CARLOS_EVENTOS_ELITE,
                workspaceId: WS_EVENTOS_ELITE,
                recipientEmail: 'carlos.mendoza@eventoselite.com',
                invitedById: USER_ANA_ID,
                role: WorkspaceMemberRole.ORGANIZER,
                acceptToken: null,
                tokenExpiresAt: null,
                status: WorkspaceInvitationStatus.ACCEPTED,
            },
        ];
    }

    protected async findExisting(
        repository: Repository<WorkspaceInvitationEntity>,
        item: DeepPartial<WorkspaceInvitationEntity>,
    ): Promise<WorkspaceInvitationEntity | null> {
        return repository.findOne({
            where: {
                workspaceId: item.workspaceId as string,
                recipientEmail: item.recipientEmail,
            },
        });
    }
}
