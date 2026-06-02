import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
} from 'typeorm';
import { EventEntity } from './event.entity';
import { UserEntity } from './user.entity';

@Entity('event_share_links')
export class EventShareLinkEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ type: 'varchar', length: 64, unique: true })
    token: string;

    @Column({ name: 'organizer_message', type: 'text', nullable: true })
    organizerMessage: string | null;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @Column({ name: 'revoked_at', type: 'timestamp', nullable: true })
    revokedAt: Date | null;

    @Column({ name: 'created_by_id', type: 'uuid' })
    createdById: string;

    @Column({ name: 'event_id', type: 'uuid' })
    @Index('IDX_ESL_EVENT_ID')
    eventId: string;

    @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'created_by_id' })
    createdBy: UserEntity;

    @ManyToOne(() => EventEntity, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'event_id' })
    event: EventEntity;
}
