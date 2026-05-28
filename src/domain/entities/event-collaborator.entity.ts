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
import { EventEntity } from './event.entity';
import { UserEntity } from './user.entity';
import { EventCollaboratorInvitationEntity } from './event-collaborator-invitation.entity';
import { EventCollaboratorRole } from '../enums/event-collaborator-role.enum';

@Entity('event_collaborators')
export class EventCollaboratorEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'enum', enum: EventCollaboratorRole })
    role: EventCollaboratorRole;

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

    @Column({ name: 'event_id', type: 'uuid' })
    eventId: string;

    @ManyToOne(() => EventCollaboratorInvitationEntity, { nullable: true, onDelete: 'SET NULL' })
    @JoinColumn({ name: 'invitation_id' })
    invitation: EventCollaboratorInvitationEntity | null;

    @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user: UserEntity;

    @ManyToOne(() => EventEntity, (event) => event.collaborators, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'event_id' })
    event: EventEntity;
}
