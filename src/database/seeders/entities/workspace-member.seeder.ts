import { Repository, DeepPartial } from 'typeorm';
import { Seeder } from '../config/seeder';
import { WorkspaceMemberEntity } from '../../../domain/entities/workspace-member.entity';
import { WorkspaceMemberRole } from '../../../domain/enums/workspace-member-role.enum';
import { USER_ANA_ID, USER_CARLOS_ID, USER_JOSE_ID } from './user.seeder';
import { WS_ANA_PERSONAL, WS_CARLOS_PERSONAL, WS_EVENTOS_ELITE, WS_JOSE_PERSONAL } from './workspace.seeder';
import { INV_CARLOS_EVENTOS_ELITE } from './workspace-member-invitation.seeder';

export class WorkspaceMemberSeeder extends Seeder<WorkspaceMemberEntity> {
    protected entity = WorkspaceMemberEntity;

    protected async build(): Promise<DeepPartial<WorkspaceMemberEntity>[]> {
        const environment = process.env.NODE_ENV || 'local';

        if (environment !== 'local' && environment !== 'development') {
            return [];
        }

        return [
            {
                id: 'bb0e8400-e29b-41d4-a716-446655440001',
                workspaceId: WS_ANA_PERSONAL,
                userId: USER_ANA_ID,
                role: WorkspaceMemberRole.OWNER,
                invitationId: null,
            },
            {
                id: 'bb0e8400-e29b-41d4-a716-446655440002',
                workspaceId: WS_CARLOS_PERSONAL,
                userId: USER_CARLOS_ID,
                role: WorkspaceMemberRole.OWNER,
                invitationId: null,
            },
            // Ana como owner del equipo "Eventos Élite"
            {
                id: 'bb0e8400-e29b-41d4-a716-446655440003',
                workspaceId: WS_EVENTOS_ELITE,
                userId: USER_ANA_ID,
                role: WorkspaceMemberRole.OWNER,
                invitationId: null,
            },
            // Carlos como organizer del equipo "Eventos Élite" — invitado por Ana
            {
                id: 'bb0e8400-e29b-41d4-a716-446655440004',
                workspaceId: WS_EVENTOS_ELITE,
                userId: USER_CARLOS_ID,
                role: WorkspaceMemberRole.ORGANIZER,
                invitationId: INV_CARLOS_EVENTOS_ELITE,
            },
            {
                id: 'bb0e8400-e29b-41d4-a716-446655440005',
                workspaceId: WS_JOSE_PERSONAL,
                userId: USER_JOSE_ID,
                role: WorkspaceMemberRole.OWNER,
                invitationId: null,
            },
        ];
    }

    protected async findExisting(
        repository: Repository<WorkspaceMemberEntity>,
        item: DeepPartial<WorkspaceMemberEntity>,
    ): Promise<WorkspaceMemberEntity | null> {
        return repository.findOne({
            where: {
                workspaceId: item.workspaceId as string,
                userId: item.userId as string,
            },
        });
    }
}
