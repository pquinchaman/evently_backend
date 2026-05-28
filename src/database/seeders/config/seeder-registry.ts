import { Seeder } from './seeder';
import { UserSeeder } from '../entities/user.seeder';
import { WorkspaceSeeder } from '../entities/workspace.seeder';
import { WorkspaceInvitationSeeder } from '../entities/workspace-invitation.seeder';
import { WorkspaceMemberSeeder } from '../entities/workspace-member.seeder';
import { EventSeeder } from '../entities/event.seeder';

// El orden importa: cada seeder depende del anterior
export const seederRegistry: Seeder<any>[] = [
    new UserSeeder(),
    new WorkspaceSeeder(),
    new WorkspaceInvitationSeeder(),
    new WorkspaceMemberSeeder(),
    new EventSeeder(),
];
