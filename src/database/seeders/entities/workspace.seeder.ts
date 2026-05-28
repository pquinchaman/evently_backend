import { Repository, DeepPartial } from 'typeorm';
import { Seeder } from '../config/seeder';
import { WorkspaceEntity } from '../../../domain/entities/workspace.entity';
import { WorkspaceType } from '../../../domain/enums/workspace-type.enum';
import { USER_ANA_ID, USER_CARLOS_ID, USER_JOSE_ID } from './user.seeder';

export const WS_ANA_PERSONAL    = 'aa0e8400-e29b-41d4-a716-446655440001';
export const WS_CARLOS_PERSONAL = 'aa0e8400-e29b-41d4-a716-446655440002';
export const WS_EVENTOS_ELITE   = 'aa0e8400-e29b-41d4-a716-446655440003';
export const WS_JOSE_PERSONAL   = 'aa0e8400-e29b-41d4-a716-446655440004';

export class WorkspaceSeeder extends Seeder<WorkspaceEntity> {
    protected entity = WorkspaceEntity;

    protected async build(): Promise<DeepPartial<WorkspaceEntity>[]> {
        const environment = process.env.NODE_ENV || 'local';

        if (environment !== 'local' && environment !== 'development') {
            return [];
        }

        return [
            // Personal de Ana — requerido para que su login genere el JWT
            {
                id: WS_ANA_PERSONAL,
                name: 'Ana Torres',
                type: WorkspaceType.PERSONAL,
                slug: 'ana-torres',
                ownerId: USER_ANA_ID,
            },
            // Personal de Carlos — requerido para que su login genere el JWT
            {
                id: WS_CARLOS_PERSONAL,
                name: 'Carlos Mendoza',
                type: WorkspaceType.PERSONAL,
                slug: 'carlos-mendoza',
                ownerId: USER_CARLOS_ID,
            },
            // Workspace del equipo de la agencia — escenario B2B
            {
                id: WS_EVENTOS_ELITE,
                name: 'Eventos Élite',
                type: WorkspaceType.TEAM,
                slug: 'eventos-elite',
                ownerId: USER_ANA_ID,
                contactEmail: 'hola@eventoselite.com',
            },
            // Personal de José — usuario B2C
            {
                id: WS_JOSE_PERSONAL,
                name: 'José García',
                type: WorkspaceType.PERSONAL,
                slug: 'jose-garcia',
                ownerId: USER_JOSE_ID,
            },
        ];
    }

    protected async findExisting(
        repository: Repository<WorkspaceEntity>,
        item: DeepPartial<WorkspaceEntity>,
    ): Promise<WorkspaceEntity | null> {
        return repository.findOne({ where: { slug: item.slug } });
    }
}
