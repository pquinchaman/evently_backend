import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    DeleteDateColumn,
    ManyToOne,
    OneToMany,
    OneToOne,
    JoinColumn,
    Index,
} from 'typeorm';
import { EventEntity } from './event.entity';
import { GuestEntity } from './guest.entity';
import { RsvpEntity } from './rsvp.entity';
import { UserEntity } from './user.entity';

@Entity('invitation_groups')
@Index('idx_invitation_groups_event_id', ['eventId'])
@Index('idx_invitation_groups_archived_at', ['archivedAt'])
export class InvitationGroupEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'code', type: 'varchar', length: 32, unique: true })
    code: string;

    @Column({ name: 'label', type: 'varchar', length: 150, nullable: true })
    label: string | null;

    @Column({ name: 'companion_limit', type: 'int', default: 0 })
    companionLimit: number;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @DeleteDateColumn({ name: 'archived_at' })
    archivedAt: Date | null;

    @Column({ name: 'created_by_id', type: 'uuid' })
    createdById: string;

    @Column({ name: 'archived_by_id', type: 'uuid', nullable: true })
    archivedById: string | null;

    @Column({ name: 'event_id', type: 'uuid' })
    eventId: string;

    @ManyToOne(() => UserEntity, { onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'created_by_id' })
    createdBy: UserEntity;

    @ManyToOne(() => UserEntity, { onDelete: 'SET NULL', nullable: true })
    @JoinColumn({ name: 'archived_by_id' })
    archivedBy: UserEntity | null;

    @ManyToOne(() => EventEntity, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'event_id' })
    event: EventEntity;

    @OneToMany(() => GuestEntity, (guest) => guest.invitationGroup)
    guests: GuestEntity[];

    @OneToOne(() => RsvpEntity, (rsvp) => rsvp.invitationGroup)
    rsvp: RsvpEntity;
}
