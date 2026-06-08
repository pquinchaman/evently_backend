import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    DeleteDateColumn,
    ManyToOne,
    JoinColumn,
} from 'typeorm';
import { WorkspaceEntity } from './workspace.entity';
import { UserEntity } from './user.entity';
import { WorkspaceMemberInvitationEntity } from './workspace-member-invitation.entity';
import { WorkspaceMemberRole } from '../enums/workspace-member-role.enum';

@Entity('workspace_members')
export class WorkspaceMemberEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'enum', enum: WorkspaceMemberRole })
    role: WorkspaceMemberRole;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @DeleteDateColumn({ name: 'deleted_at' })
    deletedAt: Date | null;

    @Column({ name: 'invitation_id', type: 'uuid', nullable: true })
    invitationId: string | null;

    @Column({ name: 'user_id', type: 'uuid' })
    userId: string;

    @Column({ name: 'workspace_id', type: 'uuid' })
    workspaceId: string;

    @ManyToOne(() => WorkspaceMemberInvitationEntity, { nullable: true, onDelete: 'SET NULL' })
    @JoinColumn({ name: 'invitation_id' })
    invitation: WorkspaceMemberInvitationEntity | null;

    @ManyToOne(() => UserEntity, (user) => user.workspaceMemberships, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user: UserEntity;

    @ManyToOne(() => WorkspaceEntity, (workspace) => workspace.members, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'workspace_id' })
    workspace: WorkspaceEntity;
}
