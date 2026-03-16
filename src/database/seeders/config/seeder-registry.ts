import { Seeder } from './seeder';
import { UserSeeder } from '../entities/user.seeder';
import { EventSeeder } from '../entities/event.seeder';

export const seederRegistry: Seeder<any>[] = [
    new UserSeeder(),
    // new EventSeeder(),
    // Aquí puedes agregar más seeders para ejecutar
];
