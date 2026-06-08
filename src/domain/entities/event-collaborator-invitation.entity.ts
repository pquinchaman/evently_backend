import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
} from 'typeorm';
import { EventEntity } from './event.entity';
import { UserEntity } from './user.entity';
import { EventCollaboratorRole } from '../enums/event-collaborator-role.enum';
import { EventCollaboratorInvitationStatus } from '../enums/event-collaborator-invitation-status.enum';

@Entity('event_collaborator_invitations')
export class EventCollaboratorInvitationEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'enum', enum: EventCollaboratorRole })
    role: EventCollaboratorRole;

    @Column({ name: 'recipient_email', type: 'varchar', length: 255 })
    recipientEmail: string;

    @Column({ name: 'accept_token', type: 'varchar', length: 64, nullable: true })
    acceptToken: string | null;

    @Column({
        type: 'enum',
        enum: EventCollaboratorInvitationStatus,
        default: EventCollaboratorInvitationStatus.PENDING,
    })
    status: EventCollaboratorInvitationStatus;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @Column({ name: 'token_expires_at', type: 'datetime', nullable: true })
    tokenExpiresAt: Date | null;

    @Column({ name: 'invited_by_id', type: 'uuid' })
    invitedById: string;

    @Column({ name: 'event_id', type: 'uuid' })
    eventId: string;

    @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'invited_by_id' })
    invitedBy: UserEntity;

    @ManyToOne(() => EventEntity, (event) => event.collaboratorInvitations, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'event_id' })
    event: EventEntity;
}
