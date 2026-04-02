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

@Entity('invitation_groups')
@Index('idx_invitation_groups_event_id', ['eventId'])
@Index('idx_invitation_groups_archived_at', ['archivedAt'])
export class InvitationGroupEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'invitation_code', type: 'varchar', length: 32, unique: true })
    invitationCode: string;

    @Column({ name: 'invitation_label', type: 'varchar', length: 150, nullable: true })
    invitationLabel: string | null;

    @Column({ name: 'contact_email', type: 'varchar', length: 255, nullable: true })
    contactEmail: string | null;

    @Column({ name: 'contact_phone', type: 'varchar', length: 20, nullable: true })
    contactPhone: string | null;

    @Column({ name: 'open_companion_capacity', type: 'int', default: 0 })
    openCompanionCapacity: number;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @DeleteDateColumn({ name: 'archived_at' })
    archivedAt: Date | null;

    @Column({ name: 'event_id', type: 'uuid' })
    eventId: string;

    @ManyToOne(() => EventEntity, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'event_id' })
    event: EventEntity;

    @OneToMany(() => GuestEntity, (guest) => guest.invitationGroup)
    guests: GuestEntity[];

    @OneToOne(() => RsvpEntity, (rsvp) => rsvp.invitationGroup)
    rsvp: RsvpEntity;
}
