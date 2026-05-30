import { Repository, DeepPartial } from 'typeorm';
import { Seeder } from '../config/seeder';
import { WorkspaceMemberInvitationEntity } from '../../../domain/entities/workspace-member-invitation.entity';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';
import { WorkspaceMemberInvitationStatus } from '../../../domain/enums/workspace-member-invitation-status.enum';
import { USER_ANA_ID, USER_CARLOS_ID } from './user.seeder';
import { WS_EVENTOS_ELITE } from './workspace.seeder';

// Carlos invitado por Ana al workspace del equipo
export const INV_CARLOS_EVENTOS_ELITE = 'cc0e8400-e29b-41d4-a716-446655440001';

export class WorkspaceMemberInvitationSeeder extends Seeder<WorkspaceMemberInvitationEntity> {
    protected entity = WorkspaceMemberInvitationEntity;

    protected async build(): Promise<DeepPartial<WorkspaceMemberInvitationEntity>[]> {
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
                status: WorkspaceMemberInvitationStatus.ACCEPTED,
            },
        ];
    }

    protected async findExisting(
        repository: Repository<WorkspaceMemberInvitationEntity>,
        item: DeepPartial<WorkspaceMemberInvitationEntity>,
    ): Promise<WorkspaceMemberInvitationEntity | null> {
        return repository.findOne({
            where: {
                workspaceId: item.workspaceId as string,
                recipientEmail: item.recipientEmail,
            },
        });
    }
}
