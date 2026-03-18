import { 
    Entity, 
    PrimaryGeneratedColumn, 
    Column, 
    CreateDateColumn, 
    UpdateDateColumn,
    ManyToOne,
    OneToOne,
    JoinColumn 
} from 'typeorm';
import { EventEntity } from './event.entity';
import { RsvpEntity } from './rsvp.entity';

@Entity('guests')
export class GuestEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'event_id', type: 'uuid' })
    eventId: string;

    @Column({ type: 'varchar', length: 150 })
    name: string;

    @Column({ type: 'varchar', length: 255, nullable: true })
    email: string;

    @Column({ type: 'varchar', length: 20, nullable: true })
    phone: string;

    @Column({ name: 'invitation_code', type: 'varchar', length: 20, unique: true })
    invitationCode: string;

    @Column({ name: 'max_companions', type: 'int', default: 0 })
    maxCompanions: number;

    @ManyToOne(() => EventEntity, (event) => event.guests, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'event_id' })
    event: EventEntity;

    @OneToOne(() => RsvpEntity, (rsvp) => rsvp.guest)
    rsvp: RsvpEntity;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
