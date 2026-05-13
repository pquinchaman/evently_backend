import { Repository, DeepPartial } from 'typeorm';
import { Seeder } from '../config/seeder';
import { UserEntity } from '../../../domain/entities/user.entity';
import * as bcrypt from 'bcrypt';

export class UserSeeder extends Seeder<UserEntity> {
    protected entity = UserEntity;

    protected async build(): Promise<DeepPartial<UserEntity>[]> {
        const environment = process.env.NODE_ENV || 'local';
        const users: DeepPartial<UserEntity>[] = [];


        // Usuario de prueba para desarrollo
        if (environment === 'local' || environment === 'development') {
            const hashedPassword = await bcrypt.hash('8t=RCVL)', 10);
            users.push({
                id: '550e8400-e29b-41d4-a716-446655440001',
                firstName: 'Admin',
                lastName: 'User',
                fullName: 'Admin User',
                email: 'admin@evently.com',
                passwordHash: hashedPassword,
            });

            // Usuario organizador de ejemplo
            const organizerPassword = await bcrypt.hash('organizador123', 10);
            users.push({
                id: '550e8400-e29b-41d4-a716-446655440002',
                firstName: 'Patricio',
                lastName: 'Quinchaman',
                fullName: 'Patricio Quinchaman',
                email: 'patricio.quinchaman@evently.com',
                passwordHash: organizerPassword,
            });
        }

        return users;
    }

    protected async findExisting(
        repository: Repository<UserEntity>,
        item: DeepPartial<UserEntity>
    ): Promise<UserEntity | null> {
        return repository.findOne({
            where: { email: item.email }
        });
    }
}
