import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
} from 'typeorm';
import { WorkspaceEntity } from './workspace.entity';
import { UserEntity } from './user.entity';
import { WorkspaceMemberRole } from '../enums/workspace-member-role.enum';
import { WorkspaceMemberInvitationStatus } from '../enums/workspace-member-invitation-status.enum';

@Entity('workspace_member_invitations')
export class WorkspaceMemberInvitationEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'enum', enum: WorkspaceMemberRole })
    role: WorkspaceMemberRole;

    @Column({ name: 'recipient_email', type: 'varchar', length: 255 })
    recipientEmail: string;

    @Column({ name: 'accept_token', type: 'varchar', length: 64, nullable: true })
    acceptToken: string | null;

    @Column({
        type: 'enum',
        enum: WorkspaceMemberInvitationStatus,
        default: WorkspaceMemberInvitationStatus.PENDING,
    })
    status: WorkspaceMemberInvitationStatus;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @Column({ name: 'token_expires_at', type: 'datetime', nullable: true })
    tokenExpiresAt: Date | null;

    @Column({ name: 'invited_by_id', type: 'uuid' })
    invitedById: string;

    @Column({ name: 'workspace_id', type: 'uuid' })
    workspaceId: string;

    @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'invited_by_id' })
    invitedBy: UserEntity;

    @ManyToOne(() => WorkspaceEntity, (workspace) => workspace.invitations, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'workspace_id' })
    workspace: WorkspaceEntity;
}
