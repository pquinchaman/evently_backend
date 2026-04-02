import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    OneToOne,
    JoinColumn,
    Index,
} from 'typeorm';
import { InvitationGroupEntity } from './invitation-group.entity';
import { RsvpStatus } from '../enums/rsvp-status.enum';

@Entity('rsvps')
@Index('idx_rsvps_status', ['status'])
export class RsvpEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({
        type: 'enum',
        enum: RsvpStatus,
        default: RsvpStatus.PENDING,
    })
    status: RsvpStatus;

    @Column({ name: 'confirmed_guest_count', type: 'int', default: 0 })
    confirmedGuestCount: number;

    @Column({ name: 'confirmed_open_companion_count', type: 'int', default: 0 })
    confirmedOpenCompanionCount: number;

    @Column({ name: 'confirmed_at', type: 'timestamp', nullable: true })
    confirmedAt: Date | null;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @Column({ name: 'invitation_group_id', type: 'uuid', unique: true })
    invitationGroupId: string;

    @OneToOne(() => InvitationGroupEntity, (invitationGroup) => invitationGroup.rsvp, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'invitation_group_id' })
    invitationGroup: InvitationGroupEntity;
}
