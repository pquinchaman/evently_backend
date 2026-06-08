import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
    JoinColumn,
} from 'typeorm';
import { EventEntity } from './event.entity';
import { UserEntity } from './user.entity';

@Entity('event_claim_requests')
export class EventClaimRequestEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'verification_code_hash', type: 'varchar', length: 72 })
    verificationCodeHash: string;

    @Column({ name: 'expires_at', type: 'datetime' })
    expiresAt: Date;

    @Column({ name: 'verified_at', type: 'datetime', nullable: true })
    verifiedAt: Date | null;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @Column({ name: 'event_id', type: 'uuid' })
    eventId: string;

    @Column({ name: 'requested_by_id', type: 'uuid' })
    requestedById: string;

    @ManyToOne(() => EventEntity, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'event_id' })
    event: EventEntity;

    @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'requested_by_id' })
    requestedBy: UserEntity;
}
