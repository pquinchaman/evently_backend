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
import { WorkspaceEntity } from './workspace.entity';
import { InvitationGroupEntity } from './invitation-group.entity';
import { EventCollaboratorInvitationEntity } from './event-collaborator-invitation.entity';
import { EventCollaboratorEntity } from './event-collaborator.entity';
import { EventType } from '../enums/event-type.enum';
import { EventStatus } from '../enums/event-status.enum';

@Entity('events')
export class EventEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 200 })
    title: string;

    @Column({ type: 'text', nullable: true })
    description: string | null;

    @Column({ type: 'varchar', length: 255, unique: true })
    slug: string;

    @Column({ name: 'type', type: 'enum', enum: EventType, default: EventType.WEDDING })
    type: EventType;

    @Column({ name: 'status', type: 'enum', enum: EventStatus, default: EventStatus.DRAFT })
    status: EventStatus;

    @Column({ name: 'starts_at', type: 'datetime' })
    startsAt: Date;

    @Column({ name: 'ends_at', type: 'datetime', nullable: true })
    endsAt: Date | null;

    @Column({ name: 'time_zone', type: 'varchar', length: 100 })
    timeZone: string;

    @Column({ name: 'venue_name', type: 'varchar', length: 255, nullable: true })
    venueName: string | null;

    @Column({ name: 'venue_address', type: 'text', nullable: true })
    venueAddress: string | null;

    @Column({ name: 'can_rsvp', type: 'boolean', default: true })
    canRsvp: boolean;

    @Column({ name: 'contact_email', type: 'varchar', length: 255, nullable: true })
    contactEmail: string | null;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @Column({ name: 'created_by_id', type: 'uuid' })
    createdById: string;

    @Column({ name: 'updated_by_id', type: 'uuid', nullable: true })
    updatedById: string | null;

    @Column({ name: 'workspace_id', type: 'uuid' })
    workspaceId: string;

    @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'created_by_id' })
    createdBy: UserEntity;

    @ManyToOne(() => UserEntity, { onDelete: 'SET NULL', nullable: true })
    @JoinColumn({ name: 'updated_by_id' })
    updatedBy: UserEntity | null;

    @ManyToOne(() => WorkspaceEntity, (workspace) => workspace.events, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'workspace_id' })
    workspace: WorkspaceEntity;

    @OneToMany(() => InvitationGroupEntity, (invitationGroup) => invitationGroup.event)
    invitationGroups: InvitationGroupEntity[];

    @OneToMany(() => EventCollaboratorInvitationEntity, (invitation) => invitation.event)
    collaboratorInvitations: EventCollaboratorInvitationEntity[];

    @OneToMany(() => EventCollaboratorEntity, (collaborator) => collaborator.event)
    collaborators: EventCollaboratorEntity[];
}
