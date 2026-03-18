import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    ManyToOne,
    OneToMany,
    JoinColumn
} from 'typeorm';
import { UserEntity } from './user.entity';
import { GuestEntity } from './guest.entity';
import { EventType } from '../enums/event-type.enum';

@Entity('events')
export class EventEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 200 })
    title: string;

    @Column({ type: 'text', nullable: true })
    description: string;

    @Column({ type: 'varchar', length: 255, unique: true })
    slug: string;

    @Column({
        name: 'event_type',
        type: 'enum',
        enum: EventType,
        default: EventType.WEDDING
    })
    eventType: EventType;

    @Column({ name: 'event_date', type: 'date' })
    eventDate: Date;

    @Column({ name: 'location_name', type: 'varchar', length: 255, nullable: true })
    locationName: string;

    @Column({ name: 'location_address', type: 'text', nullable: true })
    locationAddress: string;

    @Column({ name: 'rsvp_enabled', type: 'boolean', default: true })
    rsvpEnabled: boolean;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @Column({ name: 'user_id', type: 'uuid' })
    userId: string;

    @ManyToOne(() => UserEntity, (user) => user.events, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user: UserEntity;

    @OneToMany(() => GuestEntity, (guest) => guest.event)
    guests: GuestEntity[];
}
