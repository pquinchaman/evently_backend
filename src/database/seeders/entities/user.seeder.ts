import { Repository, DeepPartial } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { Seeder } from '../config/seeder';
import { UserEntity } from '../../../domain/entities/user.entity';

export const USER_ANA_ID     = '550e8400-e29b-41d4-a716-446655440001';
export const USER_CARLOS_ID  = '550e8400-e29b-41d4-a716-446655440002';
export const USER_JOSE_ID    = '550e8400-e29b-41d4-a716-446655440003';

export class UserSeeder extends Seeder<UserEntity> {
    protected entity = UserEntity;

    protected async build(): Promise<DeepPartial<UserEntity>[]> {
        const environment = process.env.NODE_ENV || 'local';

        if (environment !== 'local' && environment !== 'development') {
            return [];
        }

        const [anaHash, carlosHash, joseHash] = await Promise.all([
            bcrypt.hash('AnaElite2027', 10),
            bcrypt.hash('CarlosElite2027', 10),
            bcrypt.hash('JoseGarcia2027', 10),
        ]);

        return [
            {
                id: USER_ANA_ID,
                firstName: 'Ana',
                lastName: 'Torres',
                fullName: 'Ana Torres',
                email: 'ana.torres@eventoselite.com',
                passwordHash: anaHash,
            },
            {
                id: USER_CARLOS_ID,
                firstName: 'Carlos',
                lastName: 'Mendoza',
                fullName: 'Carlos Mendoza',
                email: 'carlos.mendoza@eventoselite.com',
                passwordHash: carlosHash,
            },
            {
                id: USER_JOSE_ID,
                firstName: 'José',
                lastName: 'García',
                fullName: 'José García',
                email: 'jose.garcia@gmail.com',
                passwordHash: joseHash,
            },
        ];
    }

    protected async findExisting(
        repository: Repository<UserEntity>,
        item: DeepPartial<UserEntity>,
    ): Promise<UserEntity | null> {
        return repository.findOne({ where: { email: item.email } });
    }
}
