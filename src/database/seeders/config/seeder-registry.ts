import { Seeder } from './seeder';
import { UserSeeder } from '../entities/user.seeder';
import { WorkspaceSeeder } from '../entities/workspace.seeder';
import { WorkspaceMemberInvitationSeeder } from '../entities/workspace-member-invitation.seeder';
import { WorkspaceMemberSeeder } from '../entities/workspace-member.seeder';
import { EventSeeder } from '../entities/event.seeder';

// El orden importa: cada seeder depende del anterior
export const seederRegistry: Seeder<any>[] = [
    new UserSeeder(),
    new WorkspaceSeeder(),
    new WorkspaceMemberInvitationSeeder(),
    new WorkspaceMemberSeeder(),
    new EventSeeder(),
];
