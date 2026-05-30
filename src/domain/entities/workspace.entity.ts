import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    OneToMany,
    JoinColumn,
} from 'typeorm';
import { UserEntity } from './user.entity';
import { WorkspaceMemberEntity } from './workspace-member.entity';
import { WorkspaceMemberInvitationEntity } from './workspace-member-invitation.entity';
import { EventEntity } from './event.entity';
import { WorkspaceType } from '../enums/workspace-type.enum';

@Entity('workspaces')
export class WorkspaceEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 200 })
    name: string;

    @Column({ type: 'enum', enum: WorkspaceType, default: WorkspaceType.PERSONAL })
    type: WorkspaceType;

    @Column({ type: 'varchar', length: 255, unique: true })
    slug: string;

    @Column({ name: 'contact_email', type: 'varchar', length: 255, nullable: true })
    contactEmail: string | null;

    @Column({ name: 'logo_url', type: 'varchar', length: 500, nullable: true })
    logoUrl: string | null;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @Column({ name: 'owner_id', type: 'uuid' })
    ownerId: string;

    @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'owner_id' })
    owner: UserEntity;

    @OneToMany(() => WorkspaceMemberEntity, (member) => member.workspace)
    members: WorkspaceMemberEntity[];

    @OneToMany(() => WorkspaceMemberInvitationEntity, (invitation) => invitation.workspace)
    invitations: WorkspaceMemberInvitationEntity[];

    @OneToMany(() => EventEntity, (event) => event.workspace)
    events: EventEntity[];
}
