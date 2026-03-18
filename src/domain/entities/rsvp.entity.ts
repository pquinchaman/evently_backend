import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    OneToOne,
    JoinColumn
} from 'typeorm';
import { GuestEntity } from './guest.entity';
import { RsvpStatus } from '../enums/rsvp-status.enum';

@Entity('rsvps')
export class RsvpEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'guest_id', type: 'uuid', unique: true })
    guestId: string;

    @Column({ name: 'event_id', type: 'uuid' })
    eventId: string;

    @Column({
        type: 'enum',
        enum: RsvpStatus,
        default: RsvpStatus.PENDING
    })
    status: RsvpStatus;

    @Column({ type: 'int', default: 0 })
    companions: number;

    @Column({ type: 'text', nullable: true })
    message: string;

    @Column({ name: 'confirmed_at', type: 'timestamp', nullable: true })
    confirmedAt: Date;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @OneToOne(() => GuestEntity, (guest) => guest.rsvp, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'guest_id' })
    guest: GuestEntity;
}
