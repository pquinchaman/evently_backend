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
import { EventActivityAction } from '../enums/event-activity-action.enum';
import { EventActivitySubjectType } from '../enums/event-activity-subject-type.enum';
import { EntityChanges } from '../../shared/utils/changes.utils';

@Entity('event_activity')
@Index('idx_event_activity_event_created', ['eventId', 'createdAt'])
export class EventActivityEntity {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column({ name: 'event_id', type: 'uuid' })
    eventId: string;

    @ManyToOne(() => EventEntity, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'event_id' })
    event: EventEntity;

    @Column({ name: 'actor_user_id', type: 'uuid', nullable: true })
    actorUserId: string | null;

    @ManyToOne(() => UserEntity, { onDelete: 'SET NULL', nullable: true })
    @JoinColumn({ name: 'actor_user_id' })
    actor: UserEntity | null;

    @Column({ name: 'actor_label', type: 'varchar', length: 200 })
    actorLabel: string;

    @Column({ type: 'enum', enum: EventActivityAction })
    action: EventActivityAction;

    @Column({ name: 'subject_type', type: 'varchar', length: 50 })
    subjectType: EventActivitySubjectType;

    @Column({ name: 'subject_id', type: 'uuid', nullable: true })
    subjectId: string | null;

    @Column({ name: 'subject_label', type: 'varchar', length: 200, nullable: true })
    subjectLabel: string | null;

    @Column({ type: 'json', nullable: true })
    changes: EntityChanges | null;

    @Column({ type: 'json', nullable: true })
    metadata: Record<string, unknown> | null;

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;
}
